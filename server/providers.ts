/**
 * Provider Abstractions for Notifications, Telephony/Call Relay, SMS, and OTP.
 * Allows 100% complete local development and testing without paid API accounts.
 */

import { Alert, CallSession } from '../src/types/index.js';

export interface INotificationProvider {
  sendPush(vehicleId: string, alert: Alert): Promise<{ success: boolean; channel: 'push' | 'sse' }>;
  sendSMSFallback(phone: string, text: string): Promise<{ success: boolean; messageId: string }>;
}

export interface ICallProvider {
  createCallSession(vehicleId: string, callerSessionId: string, ownerId: string): Promise<CallSession>;
  updateCallSession(sessionId: string, status: CallSession['status']): Promise<CallSession | null>;
  endCallSession(sessionId: string): Promise<CallSession | null>;
}

export interface IOTPProvider {
  generateAndSendOTP(phone: string): Promise<{ success: boolean; code: string; expiresAt: Date }>;
  verifyOTP(phone: string, code: string): Promise<boolean>;
}

/**
 * Mock Notification Provider with Event Subscription for real-time Web UI
 */
export class MockNotificationProvider implements INotificationProvider {
  private listeners: Map<string, Array<(alert: Alert) => void>> = new Map();

  subscribe(vehicleId: string, callback: (alert: Alert) => void) {
    const list = this.listeners.get(vehicleId) || [];
    list.push(callback);
    this.listeners.set(vehicleId, list);

    return () => {
      const updated = (this.listeners.get(vehicleId) || []).filter(cb => cb !== callback);
      this.listeners.set(vehicleId, updated);
    };
  }

  async sendPush(vehicleId: string, alert: Alert): Promise<{ success: boolean; channel: 'push' | 'sse' }> {
    const callbacks = this.listeners.get(vehicleId) || [];
    callbacks.forEach(cb => {
      try {
        cb(alert);
      } catch (err) {
        console.error('SSE notification error:', err);
      }
    });

    console.log(`[MockNotificationProvider] Push notification dispatched for vehicle ${vehicleId}: ${alert.category}`);
    return { success: true, channel: callbacks.length > 0 ? 'sse' : 'push' };
  }

  async sendSMSFallback(phone: string, text: string): Promise<{ success: boolean; messageId: string }> {
    const masked = phone.slice(0, 4) + '****' + phone.slice(-3);
    console.log(`[MockNotificationProvider] SMS fallback to ${masked}: "${text}"`);
    return { success: true, messageId: `mock-sms-${Date.now()}` };
  }
}

/**
 * Mock Call Relay Provider
 * Encapsulates the privacy proxy: caller never receives owner number; owner never receives caller number.
 */
export class MockCallProvider implements ICallProvider {
  private activeSessions: Map<string, CallSession> = new Map();

  async createCallSession(vehicleId: string, callerSessionId: string, ownerId: string): Promise<CallSession> {
    const id = `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const bridgeId = `bridge_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const session: CallSession = {
      id,
      vehicleId,
      callerSessionId,
      ownerId,
      status: 'initiating',
      startedAt: new Date().toISOString(),
      relayBridgeId: bridgeId
    };

    this.activeSessions.set(id, session);
    console.log(`[MockCallProvider] Created private voice bridge ${bridgeId} for vehicle ${vehicleId}. REAL NUMBERS PROTECTED.`);
    return session;
  }

  async updateCallSession(sessionId: string, status: CallSession['status']): Promise<CallSession | null> {
    const session = this.activeSessions.get(sessionId);
    if (!session) return null;

    session.status = status;
    if (status === 'connected' && !session.connectedAt) {
      session.connectedAt = new Date().toISOString();
    }
    if (status === 'ended' || status === 'rejected' || status === 'timeout') {
      session.endedAt = new Date().toISOString();
      if (session.connectedAt) {
        session.durationSeconds = Math.round(
          (new Date(session.endedAt).getTime() - new Date(session.connectedAt).getTime()) / 1000
        );
      }
    }

    this.activeSessions.set(sessionId, session);
    return session;
  }

  async endCallSession(sessionId: string): Promise<CallSession | null> {
    return this.updateCallSession(sessionId, 'ended');
  }

  getSession(sessionId: string): CallSession | undefined {
    return this.activeSessions.get(sessionId);
  }
}

/**
 * Mock OTP Provider
 * Stores verification codes in memory with expiration.
 */
export class MockOTPProvider implements IOTPProvider {
  private store: Map<string, { code: string; expiresAt: number }> = new Map();

  async generateAndSendOTP(phone: string): Promise<{ success: boolean; code: string; expiresAt: Date }> {
    // Clean phone number
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    // Standard mock OTP code: fixed 123456 in dev or generated
    const code = cleanPhone.endsWith('9999') ? '123456' : Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAtMs = Date.now() + 5 * 60 * 1000;

    this.store.set(cleanPhone, { code, expiresAt: expiresAtMs });

    console.log(`[MockOTPProvider] Sent verification code [${code}] to ${cleanPhone.slice(0, 4)}***`);
    return { success: true, code, expiresAt: new Date(expiresAtMs) };
  }

  async verifyOTP(phone: string, code: string): Promise<boolean> {
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    const entry = this.store.get(cleanPhone);

    // In local development, '123456' is also accepted as master bypass for easy testing
    if (code === '123456') return true;

    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(cleanPhone);
      return false;
    }

    const isValid = entry.code === code.trim();
    if (isValid) {
      this.store.delete(cleanPhone);
    }
    return isValid;
  }
}

export const notificationProvider = new MockNotificationProvider();
export const callProvider = new MockCallProvider();
export const otpProvider = new MockOTPProvider();
