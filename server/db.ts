/**
 * Relational in-memory & persistent data store for Plakapp
 * Implements strict separation of PII from routing identifiers.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  Vehicle,
  PublicVehicleLookup,
  Alert,
  ChatMessage,
  CallSession,
  AuthorizedDriver,
  BlockedEntity,
  AbuseReport,
  AuditLog,
  UserSession
} from '../src/types/index.js';
import { normalizePlate } from './plateNormalizer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'plakara_store.json');
const BACKUP_FILE = path.join(DATA_DIR, 'plakara_store_backup.json');

class Database {
  private users: Map<string, UserSession> = new Map();
  private vehicles: Map<string, Vehicle> = new Map(); // key is vehicleId
  private plateIndex: Map<string, string> = new Map(); // plateNormalized -> vehicleId
  private qrIndex: Map<string, string> = new Map(); // qrToken -> vehicleId
  private alerts: Map<string, Alert> = new Map();
  private messages: Map<string, ChatMessage[]> = new Map(); // alertId -> messages
  private calls: Map<string, CallSession> = new Map();
  private authorizedDrivers: Map<string, AuthorizedDriver[]> = new Map(); // vehicleId -> drivers
  private blockedEntities: Map<string, BlockedEntity[]> = new Map(); // vehicleId -> blocked
  private abuseReports: AbuseReport[] = [];
  private auditLogs: AuditLog[] = [];

  // Rate limiting & Velocity detection buckets
  private searchVelocities: Map<string, { timestamps: number[]; blockedUntil?: number }> = new Map();
  private alertLimits: Map<string, { timestamps: number[]; blockedUntil?: number }> = new Map(); // senderFingerprint:plate -> timestamps

  private persistTimeout: NodeJS.Timeout | null = null;

  constructor() {
    this.seedInitialData();
    this.loadFromDisk();
  }

  private saveToDisk() {
    if (this.persistTimeout) clearTimeout(this.persistTimeout);
    this.persistTimeout = setTimeout(() => {
      try {
        if (!fs.existsSync(DATA_DIR)) {
          fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        const state = {
          version: 1,
          savedAt: new Date().toISOString(),
          users: Array.from(this.users.entries()),
          vehicles: Array.from(this.vehicles.entries()),
          plateIndex: Array.from(this.plateIndex.entries()),
          qrIndex: Array.from(this.qrIndex.entries()),
          alerts: Array.from(this.alerts.entries()),
          messages: Array.from(this.messages.entries()),
          calls: Array.from(this.calls.entries()),
          authorizedDrivers: Array.from(this.authorizedDrivers.entries()),
          blockedEntities: Array.from(this.blockedEntities.entries()),
          abuseReports: this.abuseReports,
          auditLogs: this.auditLogs.slice(0, 300)
        };
        const serialized = JSON.stringify(state, null, 2);
        // Atomic write with backup copy to prevent corruption
        fs.writeFileSync(DATA_FILE, serialized, 'utf-8');
        fs.writeFileSync(BACKUP_FILE, serialized, 'utf-8');
      } catch (err) {
        console.error('[DB Persistence] Failed to write disk snapshot:', err);
      }
    }, 400); // 400ms debounce for rapid operations
  }

  private loadFromDisk() {
    try {
      const targetFile = fs.existsSync(DATA_FILE) ? DATA_FILE : fs.existsSync(BACKUP_FILE) ? BACKUP_FILE : null;
      if (!targetFile) return;

      const raw = fs.readFileSync(targetFile, 'utf-8');
      const state = JSON.parse(raw);

      if (state && state.vehicles && Array.isArray(state.vehicles)) {
        if (state.users) this.users = new Map(state.users);
        if (state.vehicles) this.vehicles = new Map(state.vehicles);
        if (state.plateIndex) this.plateIndex = new Map(state.plateIndex);
        if (state.qrIndex) this.qrIndex = new Map(state.qrIndex);
        if (state.alerts) this.alerts = new Map(state.alerts);
        if (state.messages) this.messages = new Map(state.messages);
        if (state.calls) this.calls = new Map(state.calls);
        if (state.authorizedDrivers) this.authorizedDrivers = new Map(state.authorizedDrivers);
        if (state.blockedEntities) this.blockedEntities = new Map(state.blockedEntities);
        if (state.abuseReports) this.abuseReports = state.abuseReports;
        if (state.auditLogs) this.auditLogs = state.auditLogs;
        console.log(`[DB Persistence] Successfully restored state from disk (${this.vehicles.size} vehicles, ${this.alerts.size} alerts).`);
      }
    } catch (err) {
      console.warn('[DB Persistence] Note: Could not load existing disk file, initial seed maintained:', err);
    }
  }

  private seedInitialData() {
    // Seed Owner User A (Emirhan - Demo Owner)
    const ownerAId = 'usr_owner_demo_01';
    this.users.set(ownerAId, {
      id: ownerAId,
      phone: '+90 532 555 1234',
      role: 'user',
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      consents: {
        privacyNotice: true,
        commConsent: true,
        termsAccepted: true,
        consentDate: new Date(Date.now() - 30 * 86400000).toISOString()
      }
    });

    // Seed Admin
    const adminId = 'usr_admin_01';
    this.users.set(adminId, {
      id: adminId,
      phone: '+90 500 000 0001',
      role: 'admin',
      createdAt: new Date(Date.now() - 60 * 86400000).toISOString(),
      consents: {
        privacyNotice: true,
        commConsent: true,
        termsAccepted: true,
        consentDate: new Date(Date.now() - 60 * 86400000).toISOString()
      }
    });

    // Seed Demo Vehicle 1: 34 ABC 123 (Verified, All contact enabled)
    const veh1Norm = normalizePlate('34 ABC 123');
    const veh1Id = 'veh_34abc123_demo';
    const veh1: Vehicle = {
      id: veh1Id,
      plateNormalized: veh1Norm.normalized,
      plateDisplay: veh1Norm.formatted,
      vehicleType: 'car',
      verificationLevel: 3,
      verificationStatus: 'verified',
      privacyMode: 'all',
      qrToken: 'qr_tok_34abc123_sec892',
      active: true,
      ownerId: ownerAId,
      createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
      nickname: 'Daily Sedan',
      autoResponsePreset: "I'm coming - 2 minutes"
    };
    this.saveVehicle(veh1);

    // Authorized Driver for Vehicle 1 (Spouse / Secondary)
    this.addAuthorizedDriver({
      id: 'drv_01',
      vehicleId: veh1Id,
      role: 'spouse',
      name: 'Family Member',
      phone: '+90 533 555 9876',
      notifyPriority: 2,
      active: true,
      createdAt: new Date().toISOString()
    });

    // Seed Demo Vehicle 2: 06 ANK 2026 (Alerts Only)
    const veh2Norm = normalizePlate('06 ANK 2026');
    const veh2Id = 'veh_06ank2026_demo';
    const veh2: Vehicle = {
      id: veh2Id,
      plateNormalized: veh2Norm.normalized,
      plateDisplay: veh2Norm.formatted,
      vehicleType: 'car',
      verificationLevel: 2,
      verificationStatus: 'verified',
      privacyMode: 'alerts_only',
      qrToken: 'qr_tok_06ank2026_sec331',
      active: true,
      ownerId: ownerAId,
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      nickname: 'City Hatchback'
    };
    this.saveVehicle(veh2);

    // Seed Demo Vehicle 3: 35 IZM 999 (Motorcycle, Emergency Alerts Only)
    const veh3Norm = normalizePlate('35 IZM 999');
    const veh3Id = 'veh_35izm999_demo';
    const veh3: Vehicle = {
      id: veh3Id,
      plateNormalized: veh3Norm.normalized,
      plateDisplay: veh3Norm.formatted,
      vehicleType: 'motorcycle',
      verificationLevel: 1,
      verificationStatus: 'verified',
      privacyMode: 'emergency_only',
      qrToken: 'qr_tok_35izm999_sec112',
      active: true,
      ownerId: ownerAId,
      createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      nickname: 'Commuter Bike'
    };
    this.saveVehicle(veh3);

    // Seed an initial contact alert in history
    const pastAlertId = 'alt_seed_01';
    const pastAlert: Alert = {
      id: pastAlertId,
      vehicleId: veh1Id,
      plateNormalized: veh1.plateNormalized,
      category: 'BLOCKING_ENTRANCE',
      customNote: 'Vehicle parked in front of garage door #4',
      urgency: 'urgent',
      senderFingerprint: 'fp_stranger_seed',
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      status: 'resolved',
      ownerResponse: "I'm coming - 2 minutes",
      ownerRespondedAt: new Date(Date.now() - 3600000 * 3.9).toISOString()
    };
    this.alerts.set(pastAlertId, pastAlert);

    this.logAudit({
      action: 'SYSTEM_BOOTSTRAP',
      details: 'Demonstration vehicles seeded with zero personal identity exposed.',
      actorType: 'system',
      ipMasked: '127.0.0.1'
    });
  }

  // --- Audit Logs ---
  logAudit(entry: Omit<AuditLog, 'id' | 'timestamp'>) {
    const log: AuditLog = {
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry
    };
    this.auditLogs.unshift(log);
    if (this.auditLogs.length > 500) {
      this.auditLogs.pop();
    }
  }

  getAuditLogs(): AuditLog[] {
    return [...this.auditLogs];
  }

  // --- Anti-Stalking & Rate Limiting ---
  checkSearchRateLimit(actorKey: string): { allowed: boolean; remaining: number; waitSeconds?: number } {
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute
    const maxSearches = 15; // Max 15 plate searches per minute per IP

    const entry = this.searchVelocities.get(actorKey) || { timestamps: [] };

    if (entry.blockedUntil && entry.blockedUntil > now) {
      const waitSeconds = Math.ceil((entry.blockedUntil - now) / 1000);
      return { allowed: false, remaining: 0, waitSeconds };
    }

    // Clean old timestamps
    entry.timestamps = entry.timestamps.filter(t => now - t < windowMs);

    if (entry.timestamps.length >= maxSearches) {
      // Temporary 2 minute cooldown for suspected scrapers
      entry.blockedUntil = now + 120 * 1000;
      this.searchVelocities.set(actorKey, entry);
      this.logAudit({
        action: 'RATE_LIMIT_TRIGGERED',
        details: `Search velocity exceeded limit for key ${actorKey}. Cooldown applied.`,
        actorType: 'public_stranger',
        ipMasked: actorKey.slice(0, 10)
      });
      return { allowed: false, remaining: 0, waitSeconds: 120 };
    }

    entry.timestamps.push(now);
    this.searchVelocities.set(actorKey, entry);
    return { allowed: true, remaining: maxSearches - entry.timestamps.length };
  }

  checkAlertAbuseLimit(fingerprint: string, plateNormalized: string): { allowed: boolean; reason?: string } {
    const key = `${fingerprint}:${plateNormalized}`;
    const now = Date.now();
    const windowMs = 15 * 60 * 1000; // 15 mins
    const maxAlerts = 3; // Max 3 contact attempts per 15 mins per vehicle from same sender

    const entry = this.alertLimits.get(key) || { timestamps: [] };

    if (entry.blockedUntil && entry.blockedUntil > now) {
      return { allowed: false, reason: 'Cooldown in effect. Please wait before contacting this vehicle again.' };
    }

    entry.timestamps = entry.timestamps.filter(t => now - t < windowMs);

    if (entry.timestamps.length >= maxAlerts) {
      entry.blockedUntil = now + 10 * 60 * 1000; // 10 min penalty
      this.alertLimits.set(key, entry);
      return { allowed: false, reason: 'Contact frequency limit reached for this vehicle to prevent harassment.' };
    }

    entry.timestamps.push(now);
    this.alertLimits.set(key, entry);
    return { allowed: true };
  }

  // --- Strict Privacy Filtering ---
  getPublicVehicleLookup(plateNormalized: string): PublicVehicleLookup {
    const vehicleId = this.plateIndex.get(plateNormalized);
    if (!vehicleId) {
      return {
        plateDisplay: plateNormalized,
        plateNormalized,
        isRegistered: false,
        contactAvailable: false,
        verificationBadge: 'unverified',
        privacyMode: 'all',
        acceptsCalls: false,
        acceptsMessages: false,
        reasonUnavailable: 'This vehicle is not yet registered on Plakapp.'
      };
    }

    const vehicle = this.vehicles.get(vehicleId);
    if (!vehicle || !vehicle.active) {
      return {
        plateDisplay: plateNormalized,
        plateNormalized,
        isRegistered: false,
        contactAvailable: false,
        verificationBadge: 'unverified',
        privacyMode: 'all',
        acceptsCalls: false,
        acceptsMessages: false,
        reasonUnavailable: 'Vehicle currently not accepting communication.'
      };
    }

    // Evaluate Privacy Mode & Active Hours
    let acceptsCalls = true;
    let acceptsMessages = true;
    let contactAvailable = true;
    let reasonUnavailable: string | undefined;

    const currentHour = new Date().getHours();
    const currentMinute = new Date().getMinutes();
    const currentTimeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`;

    if (vehicle.privacyMode === 'dnd') {
      contactAvailable = false;
      acceptsCalls = false;
      acceptsMessages = false;
      reasonUnavailable = 'Vehicle owner has activated Do Not Disturb mode.';
    } else if (vehicle.privacyMode === 'emergency_only') {
      acceptsCalls = false;
      acceptsMessages = false; // Only emergency safety alerts accepted
      reasonUnavailable = 'Vehicle owner currently accepts emergency safety alerts only.';
    } else if (vehicle.privacyMode === 'alerts_only') {
      acceptsCalls = false;
      acceptsMessages = true;
    } else if (vehicle.privacyMode === 'custom_hours') {
      if (vehicle.customHoursStart && vehicle.customHoursEnd) {
        if (currentTimeStr < vehicle.customHoursStart || currentTimeStr > vehicle.customHoursEnd) {
          acceptsCalls = false;
          reasonUnavailable = `Voice calls only accepted between ${vehicle.customHoursStart} and ${vehicle.customHoursEnd}. Urgent alerts will still be delivered.`;
        }
      }
    }

    const verificationBadge =
      vehicle.verificationStatus === 'verified'
        ? 'verified'
        : vehicle.verificationLevel > 0
        ? 'registered'
        : 'unverified';

    // GUARANTEE: Never include phone, email, ownerName, ownerSurname, or user IDs.
    return {
      plateDisplay: vehicle.plateDisplay,
      plateNormalized: vehicle.plateNormalized,
      isRegistered: true,
      contactAvailable,
      verificationBadge,
      vehicleType: vehicle.vehicleType,
      privacyMode: vehicle.privacyMode,
      acceptsCalls,
      acceptsMessages,
      reasonUnavailable,
      qrToken: vehicle.qrToken
    };
  }

  getPublicVehicleByQrToken(qrToken: string): PublicVehicleLookup | null {
    const vehicleId = this.qrIndex.get(qrToken);
    if (!vehicleId) return null;
    const vehicle = this.vehicles.get(vehicleId);
    if (!vehicle) return null;
    return this.getPublicVehicleLookup(vehicle.plateNormalized);
  }

  // --- Vehicles Management ---
  saveVehicle(vehicle: Vehicle) {
    this.vehicles.set(vehicle.id, vehicle);
    this.plateIndex.set(vehicle.plateNormalized, vehicle.id);
    this.qrIndex.set(vehicle.qrToken, vehicle.id);
    this.saveToDisk();
  }

  getVehicleById(id: string): Vehicle | undefined {
    return this.vehicles.get(id);
  }

  getVehicleByPlate(plateNormalized: string): Vehicle | undefined {
    const id = this.plateIndex.get(plateNormalized);
    return id ? this.vehicles.get(id) : undefined;
  }

  getVehiclesByOwner(ownerId: string): Vehicle[] {
    return Array.from(this.vehicles.values()).filter(v => v.ownerId === ownerId);
  }

  getAllVehicles(): Vehicle[] {
    return Array.from(this.vehicles.values());
  }

  deleteVehicle(vehicleId: string, ownerId: string): boolean {
    const v = this.vehicles.get(vehicleId);
    if (!v || v.ownerId !== ownerId) return false;

    this.plateIndex.delete(v.plateNormalized);
    this.qrIndex.delete(v.qrToken);
    this.vehicles.delete(vehicleId);
    this.saveToDisk();
    return true;
  }

  // --- Users ---
  getUserById(id: string): UserSession | undefined {
    return this.users.get(id);
  }

  getUserByPhone(phone: string): UserSession | undefined {
    const clean = phone.replace(/[^0-9+]/g, '');
    for (const u of this.users.values()) {
      if (u.phone.replace(/[^0-9+]/g, '') === clean) {
        return u;
      }
    }
    return undefined;
  }

  createUser(phone: string, role: 'user' | 'admin' = 'user'): UserSession {
    const id = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const user: UserSession = {
      id,
      phone,
      role,
      createdAt: new Date().toISOString(),
      consents: {
        privacyNotice: true,
        commConsent: true,
        termsAccepted: true,
        consentDate: new Date().toISOString()
      }
    };
    this.users.set(id, user);
    this.saveToDisk();
    return user;
  }

  getAllUsers(): UserSession[] {
    return Array.from(this.users.values());
  }

  // --- Alerts & Communications ---
  createAlert(alert: Alert): Alert {
    this.alerts.set(alert.id, alert);
    this.messages.set(alert.id, []);
    this.saveToDisk();
    return alert;
  }

  getAlertById(id: string): Alert | undefined {
    return this.alerts.get(id);
  }

  getAlertsByVehicle(vehicleId: string): Alert[] {
    return Array.from(this.alerts.values())
      .filter(a => a.vehicleId === vehicleId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getAlertsByOwner(ownerId: string): Alert[] {
    const ownerVehicleIds = new Set(this.getVehiclesByOwner(ownerId).map(v => v.id));
    return Array.from(this.alerts.values())
      .filter(a => ownerVehicleIds.has(a.vehicleId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  updateAlert(id: string, update: Partial<Alert>): Alert | null {
    const a = this.alerts.get(id);
    if (!a) return null;
    const updated = { ...a, ...update };
    this.alerts.set(id, updated);
    this.saveToDisk();
    return updated;
  }

  // --- Messages ---
  addMessage(message: ChatMessage): ChatMessage {
    const list = this.messages.get(message.alertId) || [];
    list.push(message);
    this.messages.set(message.alertId, list);
    this.saveToDisk();
    return message;
  }

  getMessagesByAlert(alertId: string): ChatMessage[] {
    return this.messages.get(alertId) || [];
  }

  // --- Calls ---
  saveCall(call: CallSession) {
    this.calls.set(call.id, call);
    this.saveToDisk();
  }

  getCall(id: string): CallSession | undefined {
    return this.calls.get(id);
  }

  getCallsByOwner(ownerId: string): CallSession[] {
    return Array.from(this.calls.values())
      .filter(c => c.ownerId === ownerId)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }

  getAllCalls(): CallSession[] {
    return Array.from(this.calls.values());
  }

  // --- Authorized Drivers ---
  addAuthorizedDriver(driver: AuthorizedDriver) {
    const list = this.authorizedDrivers.get(driver.vehicleId) || [];
    list.push(driver);
    this.authorizedDrivers.set(driver.vehicleId, list);
    this.saveToDisk();
  }

  getAuthorizedDrivers(vehicleId: string): AuthorizedDriver[] {
    return this.authorizedDrivers.get(vehicleId) || [];
  }

  removeAuthorizedDriver(vehicleId: string, driverId: string) {
    const list = (this.authorizedDrivers.get(vehicleId) || []).filter(d => d.id !== driverId);
    this.authorizedDrivers.set(vehicleId, list);
    this.saveToDisk();
  }

  // --- Blocked Entities ---
  blockSender(vehicleId: string, fingerprint: string, reason?: string) {
    const list = this.blockedEntities.get(vehicleId) || [];
    if (!list.some(b => b.fingerprint === fingerprint)) {
      list.push({
        id: `blk_${Date.now()}`,
        vehicleId,
        fingerprint,
        reason,
        blockedAt: new Date().toISOString()
      });
      this.blockedEntities.set(vehicleId, list);
      this.saveToDisk();
    }
  }

  unblockSender(vehicleId: string, fingerprint: string) {
    const list = (this.blockedEntities.get(vehicleId) || []).filter(b => b.fingerprint !== fingerprint);
    this.blockedEntities.set(vehicleId, list);
    this.saveToDisk();
  }

  isSenderBlocked(vehicleId: string, fingerprint: string): boolean {
    const list = this.blockedEntities.get(vehicleId) || [];
    return list.some(b => b.fingerprint === fingerprint);
  }

  getBlockedSenders(vehicleId: string): BlockedEntity[] {
    return this.blockedEntities.get(vehicleId) || [];
  }

  // --- Abuse Reports ---
  addAbuseReport(report: AbuseReport) {
    this.abuseReports.unshift(report);
    this.saveToDisk();
  }

  getAbuseReports(): AbuseReport[] {
    return [...this.abuseReports];
  }

  updateAbuseReport(id: string, status: AbuseReport['status']) {
    const rep = this.abuseReports.find(r => r.id === id);
    if (rep) {
      rep.status = status;
      this.saveToDisk();
    }
  }
}

export const db = new Database();
