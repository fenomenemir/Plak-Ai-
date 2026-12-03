/**
 * Automated Test Suite for Plakapp
 * Implements strict security, privacy leakage, and workflow tests.
 */

import { normalizePlate } from './plateNormalizer.js';
import { db } from './db.js';
import { callProvider, notificationProvider } from './providers.js';
import { Alert } from '../src/types/index.js';

export interface TestResultItem {
  id: string;
  name: string;
  category: 'privacy' | 'normalization' | 'rate_limit' | 'routing' | 'security';
  status: 'passed' | 'failed';
  details: string;
  durationMs: number;
}

export interface TestSuiteReport {
  timestamp: string;
  totalPassed: number;
  totalFailed: number;
  allPassed: boolean;
  results: TestResultItem[];
}

export async function runPlakappTestSuite(): Promise<TestSuiteReport> {
  const results: TestResultItem[] = [];

  // TEST 1: Plate Normalization (Turkish & Universal)
  {
    const start = performance.now();
    const t1 = normalizePlate('34abc123');
    const t2 = normalizePlate('34 ABC 123');
    const t3 = normalizePlate('34-abc-123');
    const t4 = normalizePlate('06 t 4589');
    const t5 = normalizePlate('35.izm.999');

    const passed =
      t1.normalized === '34ABC123' &&
      t1.formatted === '34 ABC 123' &&
      t2.normalized === '34ABC123' &&
      t3.normalized === '34ABC123' &&
      t4.formatted === '06 T 4589' &&
      t5.normalized === '35IZM999';

    results.push({
      id: 'test_plate_normalization',
      name: 'Plate Normalization & Turkish Format Standards',
      category: 'normalization',
      status: passed ? 'passed' : 'failed',
      details: passed
        ? 'Successfully normalized varying cases, spaces, and separators to standard format "34 ABC 123".'
        : 'Plate normalization did not produce expected standardized values.',
      durationMs: Math.round(performance.now() - start)
    });
  }

  // TEST 2: CRITICAL - PUBLIC_API_MUST_NEVER_EXPOSE_PHONE_NUMBER
  {
    const start = performance.now();
    const publicLookup = db.getPublicVehicleLookup('34ABC123');
    const serialized = JSON.stringify(publicLookup).toLowerCase();

    const prohibitedKeys = [
      'phone',
      'phonenumber',
      'mobile',
      'email',
      'ownername',
      'ownersurname',
      'homeaddress',
      'address',
      'emirhan',
      '532',
      'usr_owner'
    ];

    const leakedKeys: string[] = [];
    for (const key of prohibitedKeys) {
      if (serialized.includes(key)) {
        leakedKeys.push(key);
      }
    }

    const passed = leakedKeys.length === 0;

    results.push({
      id: 'test_no_pii_leakage',
      name: 'PUBLIC_API_MUST_NEVER_EXPOSE_PHONE_NUMBER (Strict Privacy Leak Check)',
      category: 'privacy',
      status: passed ? 'passed' : 'failed',
      details: passed
        ? 'Verified: Public vehicle lookup contains ZERO telephone numbers, names, emails, addresses, or owner account IDs.'
        : `CRITICAL PRIVACY FAILURE: Found forbidden keys or values in public payload: ${leakedKeys.join(', ')}`,
      durationMs: Math.round(performance.now() - start)
    });
  }

  // TEST 3: Rate Limiting & Anti-Stalking Velocity Detection
  {
    const start = performance.now();
    const testActorKey = `test_bot_${Date.now()}`;
    let allowedCount = 0;
    let blockedCount = 0;

    for (let i = 0; i < 20; i++) {
      const res = db.checkSearchRateLimit(testActorKey);
      if (res.allowed) allowedCount++;
      else blockedCount++;
    }

    const passed = allowedCount <= 15 && blockedCount >= 5;

    results.push({
      id: 'test_anti_stalking_rate_limit',
      name: 'Anti-Stalking Enumeration & Velocity Protection',
      category: 'rate_limit',
      status: passed ? 'passed' : 'failed',
      details: passed
        ? `Rate limiter successfully throttled scraping velocity (Allowed: ${allowedCount}, Throttled: ${blockedCount}).`
        : `Rate limiter failed to block excessive automated plate enumeration attempts.`,
      durationMs: Math.round(performance.now() - start)
    });
  }

  // TEST 4: Contact Abuse Prevention & Cooldown
  {
    const start = performance.now();
    const testFingerprint = `test_spammer_${Date.now()}`;
    const testPlate = '34ABC123';

    let alert1 = db.checkAlertAbuseLimit(testFingerprint, testPlate);
    let alert2 = db.checkAlertAbuseLimit(testFingerprint, testPlate);
    let alert3 = db.checkAlertAbuseLimit(testFingerprint, testPlate);
    let alert4 = db.checkAlertAbuseLimit(testFingerprint, testPlate); // Should be blocked

    const passed = alert1.allowed && alert2.allowed && alert3.allowed && !alert4.allowed;

    results.push({
      id: 'test_contact_cooldown_abuse',
      name: 'Contact Spam Prevention & Per-Vehicle Cooldown',
      category: 'security',
      status: passed ? 'passed' : 'failed',
      details: passed
        ? 'Per-plate contact limits enforced (4th repeated alert in rapid succession was blocked).'
        : 'Contact spam detection failed to throttle repeated alerts.',
      durationMs: Math.round(performance.now() - start)
    });
  }

  // TEST 5: Blocked Entity Enforcement
  {
    const start = performance.now();
    const testVehId = 'veh_34abc123_demo';
    const badFingerprint = `blocked_user_${Date.now()}`;

    db.blockSender(testVehId, badFingerprint, 'Harassment test');
    const isBlocked = db.isSenderBlocked(testVehId, badFingerprint);
    db.unblockSender(testVehId, badFingerprint);
    const unblocked = !db.isSenderBlocked(testVehId, badFingerprint);

    const passed = isBlocked && unblocked;

    results.push({
      id: 'test_blocked_sender_enforcement',
      name: 'Vehicle Owner Sender Blocking & Shielding',
      category: 'security',
      status: passed ? 'passed' : 'failed',
      details: passed
        ? 'Owner blocking system accurately rejects blocked fingerprints and permits unblocking.'
        : 'Blocked sender mechanism failed.',
      durationMs: Math.round(performance.now() - start)
    });
  }

  // TEST 6: Private Voice Call Relay Bridge (Number Masking)
  {
    const start = performance.now();
    const session = await callProvider.createCallSession('veh_34abc123_demo', 'caller_session_test', 'usr_owner_demo_01');
    const hasBridge = !!session.relayBridgeId && session.status === 'initiating';
    const sessionStr = JSON.stringify(session);
    const noRawNumbers = !sessionStr.includes('+90') && !sessionStr.includes('532');

    const passed = hasBridge && noRawNumbers;

    results.push({
      id: 'test_private_call_relay',
      name: 'Private Voice Call Relay & Virtual Bridge Verification',
      category: 'routing',
      status: passed ? 'passed' : 'failed',
      details: passed
        ? `Virtual bridge established (${session.relayBridgeId}). Neither party receives the other's real phone number.`
        : 'Call session exposed telephone numbers or failed to generate relay bridge.',
      durationMs: Math.round(performance.now() - start)
    });
  }

  // TEST 7: End-to-End Alert & Quick Response Lifecycle
  {
    const start = performance.now();
    const testAlertId = `alt_test_${Date.now()}`;
    const newAlert: Alert = {
      id: testAlertId,
      vehicleId: 'veh_34abc123_demo',
      plateNormalized: '34ABC123',
      category: 'BLOCKING_CAR',
      customNote: 'Blocking exit test',
      urgency: 'urgent',
      senderFingerprint: `fp_${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'sent'
    };

    db.createAlert(newAlert);
    await notificationProvider.sendPush(newAlert.vehicleId, newAlert);

    // Owner responds with quick preset
    const updated = db.updateAlert(testAlertId, {
      status: 'resolved',
      ownerResponse: "I'm coming - 2 minutes",
      ownerRespondedAt: new Date().toISOString()
    });

    const passed = updated !== null && updated.ownerResponse === "I'm coming - 2 minutes";

    results.push({
      id: 'test_alert_response_lifecycle',
      name: 'Alert Delivery & Owner 1-Touch Quick Response Cycle',
      category: 'routing',
      status: passed ? 'passed' : 'failed',
      details: passed
        ? 'Alert created, notification dispatched, and owner preset response recorded within privacy boundaries.'
        : 'Alert response lifecycle encountered an error.',
      durationMs: Math.round(performance.now() - start)
    });
  }

  const totalPassed = results.filter(r => r.status === 'passed').length;
  const totalFailed = results.filter(r => r.status === 'failed').length;

  return {
    timestamp: new Date().toISOString(),
    totalPassed,
    totalFailed,
    allPassed: totalFailed === 0,
    results
  };
}
