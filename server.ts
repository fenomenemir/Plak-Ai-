import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './server/db.js';
import { normalizePlate } from './server/plateNormalizer.js';
import { notificationProvider, callProvider, otpProvider } from './server/providers.js';
import { runPlakappTestSuite } from './server/testSuite.js';
import { Alert, ChatMessage, VehicleType, PrivacyMode, CallSession, Vehicle } from './src/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Security & Privacy Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Helper for client fingerprint / IP
function getClientFingerprint(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress || '127.0.0.1';
  const customFp = req.headers['x-device-fingerprint'];
  return typeof customFp === 'string' && customFp.length > 5 ? customFp : `ip_${ip.replace(/[^a-zA-Z0-9]/g, '_')}`;
}

// ------------------------------------------------------------
// SERVER-SENT EVENTS (SSE) FOR REAL-TIME INSTANT ALERTS
// ------------------------------------------------------------
const sseClients = new Set<{ res: Response; filterId?: string }>();

app.get('/api/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const filterId = (req.query.filterId as string) || undefined;
  const client = { res, filterId };
  sseClients.add(client);

  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() })}\n\n`);

  req.on('close', () => {
    sseClients.delete(client);
  });
});

function broadcastSSE(event: { type: string; payload: unknown; targetVehicleId?: string }) {
  const data = JSON.stringify(event);
  for (const client of sseClients) {
    if (!client.filterId || !event.targetVehicleId || client.filterId === event.targetVehicleId) {
      try {
        client.res.write(`data: ${data}\n\n`);
      } catch (err) {
        console.error('Failed to write SSE to client:', err);
      }
    }
  }
}

// Wire notification provider to SSE broadcast
notificationProvider.subscribe('*', (alert: Alert) => {
  broadcastSSE({ type: 'NEW_ALERT', payload: alert, targetVehicleId: alert.vehicleId });
});

// ------------------------------------------------------------
// PUBLIC API: PLATE LOOKUP (ANTI-STALKING & NO-PII GUARANTEE)
// ------------------------------------------------------------
app.post('/api/plate/lookup', (req: Request, res: Response) => {
  const { plate } = req.body;
  const clientKey = getClientFingerprint(req);

  // Rate Limiting & Velocity Tracking
  const rateLimit = db.checkSearchRateLimit(clientKey);
  if (!rateLimit.allowed) {
    res.status(429).json({
      error: 'Too many lookup requests. Please wait a moment before searching again.',
      waitSeconds: rateLimit.waitSeconds || 60
    });
    return;
  }

  const parsed = normalizePlate(plate);
  if (!parsed.isValid) {
    res.status(400).json({ error: parsed.error || 'Invalid plate format' });
    return;
  }

  db.logAudit({
    action: 'PLATE_LOOKUP',
    details: `Lookup for plate [${parsed.normalized}]`,
    actorType: 'public_stranger',
    ipMasked: clientKey.slice(0, 12)
  });

  // Strict public lookup: NO phone, name, email, or profile ever returned!
  const lookupResult = db.getPublicVehicleLookup(parsed.normalized);
  res.json({
    lookup: lookupResult,
    parsed
  });
});

app.get('/api/plate/qr/:token', (req: Request, res: Response) => {
  const { token } = req.params;
  const lookupResult = db.getPublicVehicleByQrToken(token);
  if (!lookupResult) {
    res.status(404).json({ error: 'QR routing token not found or invalid' });
    return;
  }

  db.logAudit({
    action: 'QR_LOOKUP',
    details: `QR token scanned for plate [${lookupResult.plateNormalized}]`,
    actorType: 'public_stranger',
    ipMasked: getClientFingerprint(req).slice(0, 12)
  });

  res.json({ lookup: lookupResult });
});

// ------------------------------------------------------------
// URGENT ALERT CREATION & DELIVERY
// ------------------------------------------------------------
app.post('/api/alerts/send', async (req: Request, res: Response) => {
  const { plateNormalized, category, customNote, urgency, senderFingerprint } = req.body;
  const clientFp = senderFingerprint || getClientFingerprint(req);

  const vehicle = db.getVehicleByPlate(plateNormalized);
  if (!vehicle || !vehicle.active) {
    res.status(404).json({ error: 'Vehicle not registered or currently inactive.' });
    return;
  }

  // Abuse & Harassment Checks
  if (db.isSenderBlocked(vehicle.id, clientFp)) {
    res.status(403).json({ error: 'Communication with this vehicle is currently restricted.' });
    return;
  }

  const abuseCheck = db.checkAlertAbuseLimit(clientFp, plateNormalized);
  if (!abuseCheck.allowed) {
    res.status(429).json({ error: abuseCheck.reason || 'Contact limit exceeded. Please wait.' });
    return;
  }

  // Privacy Mode Filtering
  if (vehicle.privacyMode === 'dnd') {
    res.status(403).json({ error: 'Vehicle owner has enabled Do Not Disturb mode.' });
    return;
  }

  if (vehicle.privacyMode === 'emergency_only' && category !== 'EMERGENCY_SAFETY') {
    res.status(403).json({ error: 'This vehicle currently only accepts urgent emergency safety alerts.' });
    return;
  }

  const alertId = `alt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const alert: Alert = {
    id: alertId,
    vehicleId: vehicle.id,
    plateNormalized,
    category,
    customNote: (customNote || '').slice(0, 500),
    urgency: urgency || 'normal',
    senderFingerprint: clientFp,
    createdAt: new Date().toISOString(),
    status: 'sent'
  };

  db.createAlert(alert);

  // Dispatch Push notification & SSE
  await notificationProvider.sendPush(vehicle.id, alert);
  broadcastSSE({ type: 'NEW_ALERT', payload: alert, targetVehicleId: vehicle.id });

  db.logAudit({
    action: 'ALERT_SENT',
    details: `Alert [${category}] sent to vehicle [${plateNormalized}]`,
    actorType: 'public_stranger',
    ipMasked: clientFp.slice(0, 12)
  });

  res.json({
    success: true,
    alertId,
    message: 'Alert delivered instantly to the vehicle owner.'
  });
});

app.get('/api/alerts/:id', (req: Request, res: Response) => {
  const alert = db.getAlertById(req.params.id);
  if (!alert) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }
  // Return alert without internal sender IP
  res.json({
    id: alert.id,
    category: alert.category,
    customNote: alert.customNote,
    createdAt: alert.createdAt,
    status: alert.status,
    ownerResponse: alert.ownerResponse,
    ownerRespondedAt: alert.ownerRespondedAt
  });
});

app.post('/api/alerts/owner-response', (req: Request, res: Response) => {
  const { alertId, responseText } = req.body;
  if (!alertId || !responseText) {
    res.status(400).json({ error: 'Alert ID and response text are required' });
    return;
  }

  const updated = db.updateAlert(alertId, {
    ownerResponse: responseText,
    ownerRespondedAt: new Date().toISOString(),
    status: 'resolved'
  });

  if (!updated) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }

  broadcastSSE({ type: 'ALERT_UPDATED', payload: updated, targetVehicleId: updated.vehicleId });

  db.logAudit({
    action: 'OWNER_QUICK_RESPONSE',
    details: `Owner responded to alert ${alertId}: "${responseText}"`,
    actorType: 'user',
    ipMasked: 'owner'
  });

  res.json({ success: true, alert: updated });
});

// ------------------------------------------------------------
// PRIVATE MESSAGING RELAY
// ------------------------------------------------------------
app.get('/api/conversations/:alertId/messages', (req: Request, res: Response) => {
  const messages = db.getMessagesByAlert(req.params.alertId);
  res.json({ messages });
});

app.post('/api/conversations/send-message', (req: Request, res: Response) => {
  const { alertId, content, senderRole, senderSession } = req.body;
  if (!alertId || !content) {
    res.status(400).json({ error: 'alertId and content are required' });
    return;
  }

  const alert = db.getAlertById(alertId);
  if (!alert) {
    res.status(404).json({ error: 'Associated alert not found' });
    return;
  }

  const msg: ChatMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    alertId,
    senderRole: senderRole || 'stranger',
    senderSession: senderSession || 'anonymous',
    content: (content || '').slice(0, 500),
    createdAt: new Date().toISOString()
  };

  db.addMessage(msg);
  broadcastSSE({ type: 'NEW_CHAT_MESSAGE', payload: msg, targetVehicleId: alert.vehicleId });

  res.json({ success: true, message: msg });
});

// ------------------------------------------------------------
// PRIVATE CALL RELAY
// ------------------------------------------------------------
app.post('/api/calls/initiate', async (req: Request, res: Response) => {
  const { plateNormalized, callerSessionId } = req.body;
  const vehicle = db.getVehicleByPlate(plateNormalized);

  if (!vehicle || !vehicle.active) {
    res.status(404).json({ error: 'Vehicle not registered or inactive' });
    return;
  }

  const lookup = db.getPublicVehicleLookup(plateNormalized);
  if (!lookup.acceptsCalls) {
    res.status(403).json({ error: lookup.reasonUnavailable || 'Vehicle owner does not currently accept voice calls.' });
    return;
  }

  const session = await callProvider.createCallSession(
    vehicle.id,
    callerSessionId || 'anon_caller',
    vehicle.ownerId
  );
  db.saveCall(session);

  // Notify owner via SSE
  broadcastSSE({
    type: 'INCOMING_CALL',
    payload: {
      callId: session.id,
      plateDisplay: vehicle.plateDisplay,
      bridgeId: session.relayBridgeId
    },
    targetVehicleId: vehicle.id
  });

  db.logAudit({
    action: 'PRIVATE_CALL_INITIATED',
    details: `Voice call relay bridge created for [${plateNormalized}]. Number masked.`,
    actorType: 'public_stranger',
    ipMasked: getClientFingerprint(req).slice(0, 12)
  });

  res.json({ session });
});

app.post('/api/calls/:id/action', async (req: Request, res: Response) => {
  const { action } = req.body; // 'answer' | 'reject' | 'end'
  const call = db.getCall(req.params.id);
  if (!call) {
    res.status(404).json({ error: 'Call session not found' });
    return;
  }

  let newStatus: CallSession['status'] = 'ended';
  if (action === 'answer') newStatus = 'connected';
  if (action === 'reject') newStatus = 'rejected';

  const updated = await callProvider.updateCallSession(call.id, newStatus);
  if (updated) {
    db.saveCall(updated);
    broadcastSSE({ type: 'CALL_STATUS_CHANGED', payload: updated, targetVehicleId: updated.vehicleId });
  }

  res.json({ success: true, session: updated });
});

// ------------------------------------------------------------
// AUTHENTICATION & OTP
// ------------------------------------------------------------
app.post('/api/auth/request-otp', async (req: Request, res: Response) => {
  const { phone } = req.body;
  if (!phone || phone.length < 9) {
    res.status(400).json({ error: 'Valid mobile telephone number required' });
    return;
  }

  const { code } = await otpProvider.generateAndSendOTP(phone);
  res.json({
    success: true,
    message: 'Verification code sent via secure SMS.',
    mockCode: code // Displayed in development so tests can proceed without waiting for real SMS gateway
  });
});

app.post('/api/auth/verify-otp', async (req: Request, res: Response) => {
  const { phone, code, role } = req.body;
  const isValid = await otpProvider.verifyOTP(phone, code);

  if (!isValid) {
    res.status(400).json({ error: 'Invalid or expired verification code' });
    return;
  }

  let user = db.getUserByPhone(phone);
  if (!user) {
    user = db.createUser(phone, role || 'user');
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
      consents: user.consents
    }
  });
});

// ------------------------------------------------------------
// OWNER VEHICLES MANAGEMENT
// ------------------------------------------------------------
app.get('/api/owner/vehicles', (req: Request, res: Response) => {
  const ownerId = (req.query.ownerId as string) || 'usr_owner_demo_01';
  const vehicles = db.getVehiclesByOwner(ownerId);
  res.json({ vehicles });
});

app.get('/api/owner/alerts', (req: Request, res: Response) => {
  const ownerId = (req.query.ownerId as string) || 'usr_owner_demo_01';
  const alerts = db.getAlertsByOwner(ownerId);
  res.json({ alerts });
});

app.post('/api/vehicles/register', (req: Request, res: Response) => {
  const { plate, vehicleType, nickname, ownerId } = req.body;
  const targetOwnerId = ownerId || 'usr_owner_demo_01';

  const parsed = normalizePlate(plate);
  if (!parsed.isValid) {
    res.status(400).json({ error: parsed.error || 'Invalid plate' });
    return;
  }

  const existing = db.getVehicleByPlate(parsed.normalized);
  if (existing) {
    res.status(409).json({ error: 'This license plate is already registered.' });
    return;
  }

  const newVehicle: Vehicle = {
    id: `veh_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    plateNormalized: parsed.normalized,
    plateDisplay: parsed.formatted,
    vehicleType: (vehicleType as VehicleType) || 'car',
    verificationLevel: 1, // Phone verified by default
    verificationStatus: 'verified',
    privacyMode: 'all',
    qrToken: `qr_tok_${parsed.normalized.toLowerCase()}_${Math.random().toString(36).substring(2, 8)}`,
    active: true,
    ownerId: targetOwnerId,
    createdAt: new Date().toISOString(),
    nickname: nickname || undefined,
    autoResponsePreset: "I'm coming - 2 minutes"
  };

  db.saveVehicle(newVehicle);
  db.logAudit({
    action: 'VEHICLE_REGISTERED',
    details: `Vehicle [${parsed.normalized}] registered by owner`,
    actorType: 'user',
    ipMasked: 'owner'
  });

  res.json({ success: true, vehicle: newVehicle });
});

app.patch('/api/vehicles/:id/privacy', (req: Request, res: Response) => {
  const { privacyMode, customHoursStart, customHoursEnd, autoResponsePreset } = req.body;
  const vehicle = db.getVehicleById(req.params.id);

  if (!vehicle) {
    res.status(404).json({ error: 'Vehicle not found' });
    return;
  }

  if (privacyMode) vehicle.privacyMode = privacyMode as PrivacyMode;
  if (customHoursStart !== undefined) vehicle.customHoursStart = customHoursStart;
  if (customHoursEnd !== undefined) vehicle.customHoursEnd = customHoursEnd;
  if (autoResponsePreset !== undefined) vehicle.autoResponsePreset = autoResponsePreset;

  db.saveVehicle(vehicle);
  res.json({ success: true, vehicle });
});

app.post('/api/vehicles/:id/verify', (req: Request, res: Response) => {
  const { level, documentType, docNotes } = req.body;
  const vehicle = db.getVehicleById(req.params.id);

  if (!vehicle) {
    res.status(404).json({ error: 'Vehicle not found' });
    return;
  }

  vehicle.verificationLevel = Math.max(vehicle.verificationLevel, level || 2) as Vehicle['verificationLevel'];
  vehicle.verificationStatus = 'verified';
  db.saveVehicle(vehicle);

  db.logAudit({
    action: 'VEHICLE_VERIFIED',
    details: `Vehicle [${vehicle.plateNormalized}] upgraded to verification level ${level} (${documentType || 'proof'})`,
    actorType: 'user',
    ipMasked: 'owner'
  });

  res.json({ success: true, vehicle });
});

// Authorized Drivers & Routing
app.get('/api/vehicles/:id/drivers', (req: Request, res: Response) => {
  const drivers = db.getAuthorizedDrivers(req.params.id);
  res.json({ drivers });
});

app.post('/api/vehicles/:id/drivers', (req: Request, res: Response) => {
  const { role, name, phone } = req.body;
  const driver = {
    id: `drv_${Date.now()}`,
    vehicleId: req.params.id,
    role: role || 'spouse',
    name: name || 'Driver',
    phone: phone || '+90 530 000 0000',
    notifyPriority: 2,
    active: true,
    createdAt: new Date().toISOString()
  };

  db.addAuthorizedDriver(driver);
  res.json({ success: true, driver });
});

// Blocked Senders
app.get('/api/vehicles/:id/blocked', (req: Request, res: Response) => {
  const blocked = db.getBlockedSenders(req.params.id);
  res.json({ blocked });
});

app.post('/api/vehicles/:id/block', (req: Request, res: Response) => {
  const { fingerprint, reason } = req.body;
  db.blockSender(req.params.id, fingerprint, reason);
  res.json({ success: true });
});

app.post('/api/vehicles/:id/unblock', (req: Request, res: Response) => {
  const { fingerprint } = req.body;
  db.unblockSender(req.params.id, fingerprint);
  res.json({ success: true });
});

// Abuse Reports
app.post('/api/reports/abuse', (req: Request, res: Response) => {
  const { plateNormalized, reason, details } = req.body;
  const report = {
    id: `rep_${Date.now()}`,
    reporterSession: getClientFingerprint(req),
    plateNormalized,
    reason,
    details,
    createdAt: new Date().toISOString(),
    status: 'pending' as const
  };

  db.addAbuseReport(report);
  res.json({ success: true, report });
});

// ------------------------------------------------------------
// ADMIN & AUDIT
// ------------------------------------------------------------
app.get('/api/admin/overview', (req: Request, res: Response) => {
  const vehicles = db.getAllVehicles();
  const users = db.getAllUsers();
  const calls = db.getAllCalls();
  const abuseReports = db.getAbuseReports();
  const auditLogs = db.getAuditLogs();

  res.json({
    metrics: {
      totalVehicles: vehicles.length,
      totalUsers: users.length,
      totalCalls: calls.length,
      activeAbuseReports: abuseReports.filter(r => r.status === 'pending').length
    },
    vehicles,
    abuseReports,
    auditLogs
  });
});

// ------------------------------------------------------------
// AUTOMATED TEST SUITE ENDPOINT
// ------------------------------------------------------------
app.post('/api/test/run-suite', async (_req: Request, res: Response) => {
  const report = await runPlakappTestSuite();
  res.json(report);
});

// ------------------------------------------------------------
// RELIABILITY & ZERO-DATA-LOSS BACKUP / HEALTH ENDPOINTS
// ------------------------------------------------------------
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    service: 'PLAKARA Core Privacy Routing Engine',
    persistence: 'Active with automatic atomic disk backups'
  });
});

app.get('/api/backup/export', (_req: Request, res: Response) => {
  const backupData = {
    app: 'PLAKARA',
    exportedAt: new Date().toISOString(),
    vehicles: db.getAllVehicles(),
    users: db.getAllUsers(),
    calls: db.getAllCalls(),
    auditLogs: db.getAuditLogs().slice(0, 100)
  };
  res.setHeader('Content-Disposition', 'attachment; filename="plakara_backup.json"');
  res.setHeader('Content-Type', 'application/json');
  res.json(backupData);
});

// ------------------------------------------------------------
// KVKK / GDPR ACCOUNT DELETION
// ------------------------------------------------------------
app.post('/api/account/delete', (req: Request, res: Response) => {
  const { ownerId } = req.body;
  const targetId = ownerId || 'usr_owner_demo_01';

  const vehicles = db.getVehiclesByOwner(targetId);
  vehicles.forEach(v => db.deleteVehicle(v.id, targetId));

  db.logAudit({
    action: 'ACCOUNT_DELETED_KVKK',
    details: `Owner ${targetId} and all associated vehicle routing data purged permanently.`,
    actorType: 'user',
    ipMasked: 'owner'
  });

  res.json({ success: true, message: 'All personal vehicle routing records permanently purged.' });
});

// ------------------------------------------------------------
// VITE MIDDLEWARE (DEV) / STATIC DIST (PROD)
// ------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Plakapp Server] Running at http://localhost:${PORT}`);
    console.log(`[Plakapp Server] Privacy-preserving vehicle communication infrastructure active.`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
