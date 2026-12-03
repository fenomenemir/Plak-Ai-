export type VehicleType = 'car' | 'motorcycle' | 'commercial' | 'fleet';

export type VerificationLevel = 0 | 1 | 2 | 3 | 4;
// 0: Unverified
// 1: Phone OTP verified
// 2: Vehicle-specific document/chassis proof submitted
// 3: Document verified by admin review
// 4: Official/system verified

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'unverified';

export type PrivacyMode = 'all' | 'alerts_only' | 'emergency_only' | 'dnd' | 'custom_hours';

export interface Vehicle {
  id: string;
  plateNormalized: string; // e.g. "34ABC123"
  plateDisplay: string;    // e.g. "34 ABC 123"
  vehicleType: VehicleType;
  verificationLevel: VerificationLevel;
  verificationStatus: VerificationStatus;
  privacyMode: PrivacyMode;
  customHoursStart?: string; // e.g. "08:00"
  customHoursEnd?: string;   // e.g. "22:00"
  qrToken: string;
  active: boolean;
  ownerId: string;
  createdAt: string;
  nickname?: string;
  autoResponsePreset?: string;
}

// STRICT PUBLIC DTO: Must NEVER contain phone, email, ownerName, ownerSurname, or other PII
export interface PublicVehicleLookup {
  plateDisplay: string;
  plateNormalized: string;
  isRegistered: boolean;
  contactAvailable: boolean;
  verificationBadge: 'verified' | 'registered' | 'unverified';
  vehicleType?: VehicleType;
  privacyMode: PrivacyMode;
  acceptsCalls: boolean;
  acceptsMessages: boolean;
  reasonUnavailable?: string;
  qrToken?: string;
}

export type AlertCategory =
  | 'BLOCKING_CAR'
  | 'BLOCKING_ENTRANCE'
  | 'HEADLIGHTS_ON'
  | 'WINDOW_DOOR_OPEN'
  | 'POSSIBLE_DAMAGE'
  | 'TOWING_RISK'
  | 'FLAT_TIRE'
  | 'COLLISION_SEEN'
  | 'EMERGENCY_SAFETY'
  | 'OTHER';

export interface AlertCategoryDef {
  id: AlertCategory;
  title: string;
  subtitle: string;
  icon: string;
  urgency: 'normal' | 'urgent' | 'critical';
  isEmergency?: boolean;
}

export interface Alert {
  id: string;
  vehicleId: string;
  plateNormalized: string;
  category: AlertCategory;
  customNote?: string;
  urgency: 'normal' | 'urgent' | 'critical';
  senderFingerprint: string;
  createdAt: string;
  status: 'sent' | 'delivered' | 'read' | 'resolved' | 'dismissed';
  ownerResponse?: string;
  ownerRespondedAt?: string;
}

export interface ChatMessage {
  id: string;
  alertId: string;
  senderRole: 'stranger' | 'owner' | 'driver';
  senderSession: string;
  content: string;
  createdAt: string;
}

export interface CallSession {
  id: string;
  vehicleId: string;
  callerSessionId: string;
  ownerId: string;
  status: 'initiating' | 'ringing' | 'connected' | 'ended' | 'rejected' | 'timeout';
  startedAt: string;
  connectedAt?: string;
  endedAt?: string;
  durationSeconds?: number;
  relayBridgeId: string;
}

export interface AuthorizedDriver {
  id: string;
  vehicleId: string;
  role: 'primary' | 'spouse' | 'family' | 'employee';
  name: string; // visible only to vehicle owner
  phone: string; // visible only to vehicle owner, stored securely
  notifyPriority: number;
  active: boolean;
  createdAt: string;
}

export interface BlockedEntity {
  id: string;
  vehicleId: string;
  fingerprint: string;
  reason?: string;
  blockedAt: string;
}

export interface AbuseReport {
  id: string;
  reporterSession: string;
  plateNormalized: string;
  reason: string;
  details?: string;
  createdAt: string;
  status: 'pending' | 'reviewed' | 'action_taken' | 'dismissed';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  details: string;
  actorType: 'user' | 'public_stranger' | 'admin' | 'system';
  ipMasked: string;
}

export interface UserSession {
  id: string;
  phone: string; // masked in UI e.g. +90 5** *** 1234
  role: 'user' | 'admin';
  createdAt: string;
  consents: {
    privacyNotice: boolean;
    commConsent: boolean;
    termsAccepted: boolean;
    consentDate: string;
  };
}
