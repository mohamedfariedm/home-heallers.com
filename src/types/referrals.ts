/** Referral program admin API (backend: /api/admin/referrals). */

export type Localized = { ar: string | null; en: string | null };

export type ReferralProgramKey =
  | 'client_client'
  | 'influencer_client'
  | 'specialist_specialist'
  | 'influencer_specialist'
  | 'specialist_client';

export interface ReferralGlobalSettings {
  referral_enabled: boolean;
  link_window_days: number;
  claim_attempts_per_hour: number;
  budget_alert_percent: number;
  risk_claims_per_day: number;
  updated_by: number | null;
  updated_by_user?: UserRef;
  updated_at: string | null;
}

export interface ReferralProgram {
  key: ReferralProgramKey;
  label: Localized;
  phase: number;
  available: boolean;
  referrer_type: 'client' | 'influencer' | 'specialist';
  invitee_role: 'client' | 'specialist';
  allowed_reward_types: string[];
  allowed_benefit_types: string[];
  is_active: boolean;
  referrer_reward_type: string | null;
  referrer_reward_value: number | null;
  reward_expiry_days: number | null;
  invitee_benefit_type: string | null;
  invitee_benefit_value: number | null;
  invitee_max_discount: number | null;
  invitee_benefit_days: number | null;
  min_booking_amount: number | null;
  required_sessions: number;
  hold_days: number;
  referral_expiry_days: number;
  monthly_cap: number | null;
  terms_text: Localized;
  updated_by: number | null;
  updated_by_user?: UserRef;
  updated_at: string | null;
}

export interface ReferralSettingsResponse {
  settings: ReferralGlobalSettings;
  programs: ReferralProgram[];
}

/** A dashboard user, shown with <StaffLink>. */
export type UserRef = { id: number; name: string | null; email?: string | null } | null;

export type CommissionType = 'fixed' | 'percent';

/** How a reward was worked out. `limited`: the influencer reached their maximum. */
export interface RewardCalculation {
  type: CommissionType;
  percent: number | null;
  base_amount: number | null;
  limited: boolean;
}

export interface InfluencerDeal {
  id: number;
  influencer_id: number;
  code: string | null;
  share_url: string | null;
  program_key: ReferralProgramKey;
  commission_type?: CommissionType;
  commission_percent?: number | null;
  /** Null when the code earns a percentage. */
  fixed_amount: number | null;
  budget_cap: number | null;
  budget_reserved: number;
  budget_spent: number;
  budget_remaining: number | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  is_running: boolean;
  created_by: number | null;
  created_by_user?: UserRef;
  created_at: string | null;
}

export interface Influencer {
  id: number;
  name: string;
  mobile: string;
  status: 'active' | 'inactive';
  note: string | null;
  app_account_linked: boolean;
  deals_count?: number;
  deals?: InfluencerDeal[];
  created_by: number | null;
  created_by_user?: UserRef;
  created_at: string | null;
  updated_at: string | null;
}

export type ReferralStatus = 'registered' | 'qualified' | 'expired' | 'cancelled';
export type RewardStatus = 'pending' | 'approved' | 'paid' | 'cancelled' | 'reversed';

export interface ReferrerSummary {
  id: number;
  type: 'client' | 'influencer' | 'specialist';
  owner_id: number;
  name: string | Localized | null;
  code: string | null;
}

export interface RewardSummary {
  id: number;
  amount: string;
  currency: string;
  method: 'wallet' | 'transfer' | 'settlement';
  status: RewardStatus;
  calculation?: RewardCalculation;
  release_at?: string | null;
  approved_at?: string | null;
  paid_at?: string | null;
  cancelled_at?: string | null;
  reversed_at?: string | null;
  reversed_amount?: string | null;
  status_reason?: string | null;
  payout_id?: number | null;
  wallet_bonus_grant_id?: number | null;
}

export interface ReferralRow {
  id: number;
  program_key: ReferralProgramKey;
  status: ReferralStatus;
  source: 'link' | 'manual';
  referrer: ReferrerSummary | null;
  invitee: { id: number; name: string | Localized | null };
  reward: RewardSummary | null;
  open_flags: number;
  claimed_at: string | null;
  qualified_at: string | null;
  expires_at: string | null;
}

export interface RiskFlag {
  id: number;
  referral_id: number;
  reason: string;
  reason_label: Localized;
  details: Record<string, unknown> | null;
  status: 'open' | 'approved' | 'rejected';
  reviewed_by: number | null;
  reviewed_at: string | null;
  note: string | null;
  created_at: string | null;
}

export interface TimelineEntry {
  action: string;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  reason: string | null;
  actor: UserRef;
  at: string | null;
}

export interface ReferralDetails {
  id: number;
  program_key: ReferralProgramKey;
  status: ReferralStatus;
  source: 'link' | 'manual';
  cancelled_reason: string | null;
  referrer: ReferrerSummary | null;
  deal_id: number | null;
  invitee: { id: number; name: string | Localized | null; mobile: string | null; deleted: boolean };
  terms: Record<string, unknown> | null;
  budget_reserved: string | null;
  coupon: { id: number; code: string; is_active: boolean; ends_at: string | null; used: boolean } | null;
  qualifying_reservation: {
    id: number;
    status: string | null;
    payment_status: string | null;
    total_amount: string | number | null;
  } | null;
  reward: RewardSummary | null;
  risk_flags: RiskFlag[];
  claimed_at: string | null;
  captured_at: string | null;
  qualified_at: string | null;
  expires_at: string | null;
  cancelled_at: string | null;
  timeline: TimelineEntry[];
}

export interface ReferralOverview {
  from: string;
  to: string;
  currency: string;
  claims: number;
  qualified: number;
  expired: number;
  cancelled: number;
  rewards: Record<RewardStatus, number>;
  reward_cost: number;
  cost_per_qualified: number | null;
  open_flags: number;
  draft_payouts: number;
  by_program: { program_key: ReferralProgramKey; claims: number; qualified: number; reward_amount: number }[];
  daily: { date: string; claims: number; qualified: number }[];
}

export type PayoutStatus = 'draft' | 'approved' | 'paid';

export interface PayoutLine {
  id: number;
  reward_id: number;
  referral_id: number | null;
  code: string | null;
  claimed_at: string | null;
  qualified_at: string | null;
  amount: string;
  calculation?: RewardCalculation | null;
  note: string | null;
}

export interface ReferralPayout {
  id: number;
  influencer: { id: number; name: string | null };
  period: string;
  total: string;
  currency: string;
  status: PayoutStatus;
  lines_count: number;
  created_by: UserRef;
  approved_by: UserRef;
  approved_at: string | null;
  paid_by: UserRef;
  paid_at: string | null;
  transfer_reference: string | null;
  created_at: string | null;
  lines?: PayoutLine[];
}

export interface ReferralAuditLog {
  id: number;
  actor_type: string;
  actor: UserRef;
  action: string;
  entity_type: string;
  entity_id: string | null;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  reason: string | null;
  ip: string | null;
  created_at: string | null;
}

export interface PageResult<T> {
  data: T[];
  total: number;
}
