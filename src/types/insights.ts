/**
 * Insights API types (GET /api/admin/insights/*).
 * Contract: backend docs/insights-admin-frontend-api.md
 *
 * Rules that apply to every report:
 *  - a cell with `suppressed: true` has fewer than 5 records and its counts are `null`
 *  - money keys are present only for users with `dashboard.total_revenue`
 */

export interface InsightsEnvelope<T> {
  message?: string;
  data: T;
}

export type ReservationSourceFilter = 'Application' | 'Website' | 'Dashboard';

export interface InsightsPeriodParams {
  from?: string;
  to?: string;
  reservation_source?: ReservationSourceFilter | '';
  source_campaign?: string;
}

export interface CapacityDemandParams {
  as_of?: string;
  weeks?: number;
  horizon?: number;
  city_id?: number;
}

/** Wilson 95% interval rate. `rate`, `low`, `high` are 0..1 (null when n = 0). */
export interface Rate {
  n: number;
  successes: number;
  rate: number | null;
  low: number | null;
  high: number | null;
}

/** Rate that may carry an explanatory note instead of numbers (too few mature patients). */
export type RateOrNote =
  | Rate
  | { n: number; rate: null; low: null; high: null; note: string };

export interface InsightsPeriod {
  from: string;
  to: string;
  timezone: string;
}

export interface InsightsFilters {
  reservation_source: string | null;
  source_campaign: string | null;
}

export interface CompareResult {
  difference: number | null;
  z: number | null;
  significant: boolean;
  note?: string;
}

/* ------------------------------------------------------------------ funnel */

export type BreakdownRow =
  | {
      label: string;
      suppressed: true;
      created: null;
      submitted: null;
      secured: null;
      completed: null;
      secured_rate: null;
    }
  | {
      label: string;
      suppressed: false;
      created: number;
      submitted: number;
      secured: number;
      completed: number;
      secured_rate: Rate;
    };

export type PaymentMethodRow =
  | { label: string; suppressed: true; submitted: null; paid: null; paid_rate: null }
  | { label: string; suppressed: false; submitted: number; paid: number; paid_rate: Rate };

export interface FunnelStep {
  step: 'created' | 'submitted' | 'secured' | 'completed';
  count: number;
  rate_from_previous: Rate | null;
  rate_from_start: Rate;
}

export type FunnelRecovery =
  | { suppressed: true; reason: string }
  | {
      suppressed: false;
      design: 'observational';
      reminded: number;
      recovery_rate: Rate;
      with_coupon: Rate;
      without_coupon: Rate;
      coupon_vs_no_coupon: CompareResult;
      recovered_value?: number;
      coupon_discount_given?: number;
    };

export type PreBooking =
  | { available: false }
  | {
      available: true;
      platform: 'mobile' | 'website' | 'all';
      steps: Array<{
        step:
          | 'visited'
          | 'browsed'
          | 'started_booking'
          | 'submitted_booking'
          | 'began_checkout'
          | 'paid';
        visitors: number;
        rate_from_previous: Rate | null;
        rate_from_start: Rate | null;
      }>;
      by_campaign: Array<
        | {
            campaign_key: string;
            suppressed: true;
            visitors: null;
            started: null;
            paid: null;
            start_rate: null;
          }
        | {
            campaign_key: string;
            suppressed: false;
            visitors: number;
            started: number;
            paid: number;
            start_rate: Rate;
          }
      >;
      note: string;
    };

export interface FunnelResponse {
  period: InsightsPeriod;
  filters: InsightsFilters;
  definitions: Record<string, string>;
  steps: FunnelStep[];
  drop_off: {
    draft_never_submitted: number;
    stuck_pending_payment: number;
    payment_failed: number;
    canceled: number;
    unrealised_value?: {
      draft: number;
      stuck_pending_payment: number;
      payment_failed: number;
    };
  };
  by_reservation_source: BreakdownRow[];
  by_channel: BreakdownRow[];
  by_payment_method: PaymentMethodRow[];
  recovery: FunnelRecovery;
  pre_booking?: PreBooking;
}

/* ---------------------------------------------------------- channel-cohort */

export interface ChannelSummary {
  channel: string;
  suppressed: boolean;
  new_patients: number | null;
  bookings_per_patient?: number;
  returned_30d?: RateOrNote;
  returned_60d?: RateOrNote;
  returned_90d?: RateOrNote;
  collected_revenue?: number;
  ltv_to_date?: number;
  avg_order_value?: number | null;
}

export type CohortRow =
  | { cohort_month: string; suppressed: true; size: null; retention: [] }
  | {
      cohort_month: string;
      suppressed: false;
      size: number;
      retention: Array<Rate & { month_offset: number }>;
    };

export interface ChannelCohortResponse {
  period: InsightsPeriod;
  filters: InsightsFilters;
  definitions: Record<string, string>;
  totals: ChannelSummary;
  by_channel: ChannelSummary[];
  by_campaign?: ChannelSummary[];
  cohorts: CohortRow[];
}

/* ---------------------------------------------------------- reconciliation */

export type ExceptionSeverity = 'critical' | 'high' | 'medium' | 'info';

export interface ReconciliationException {
  code: string;
  severity: ExceptionSeverity;
  description: string;
  count: number;
  sample_reservation_ids?: number[];
  sample_attempt_ids?: number[];
  amount?: number;
}

export type TelrProvider =
  | { available: false }
  | {
      available: true;
      attempts_by_status: Record<string, number>;
      attempts_by_flow: Record<string, number>;
      success_rate: Rate;
      refund_records: number;
      needs_review: number;
    };

export type TamaraProvider =
  | { available: false }
  | {
      available: true;
      attempts_by_status: Record<string, number>;
      wallet_topups: number;
      success_rate: Rate;
      needs_review: number;
      refund_tracking: 'not_stored';
    };

export interface ReconciliationResponse {
  period: InsightsPeriod;
  filters?: InsightsFilters;
  definitions: Record<string, string>;
  summary: {
    reservations_created: number;
    valid_reservations: number;
    paid_reservations: number;
    cash_pending_reservations: number;
    collection_rate: Rate;
    billed?: number;
    collected?: number;
    outstanding?: number;
    payment_discount_given?: number;
    provider_fee_collected?: number;
  };
  by_method: Array<{
    method: string;
    submitted: number;
    paid: number;
    paid_rate: Rate;
    collected?: number;
  }>;
  /** Paid reservations by the method really used. Missing on older API versions. */
  by_actual_method?: Array<{ method: string; paid: number; collected?: number }>;
  providers: { telr: TelrProvider; tamara: TamaraProvider };
  exceptions: ReconciliationException[];
}

/* ------------------------------------------------------------------ coupons */

export interface CouponSummary {
  suppressed: boolean;
  redemptions: number | null;
  paid_bookings?: number;
  paid_rate?: Rate;
  discount_given?: number;
  discount_unrealised?: number;
  collected_revenue?: number;
  avg_discount_per_paid_booking?: number | null;
  revenue_per_discount?: number | null;
  new_patient_share?: Rate;
  existing_patient_share?: number | null;
  repeat_90d?: RateOrNote;
}

export interface CouponRoiResponse {
  period: InsightsPeriod;
  definitions: Record<string, string>;
  totals: CouponSummary;
  by_source: Array<{ source: string } & CouponSummary>;
  by_coupon: Array<
    { coupon_id: string | null; code: string | null; source: string | null } & CouponSummary
  >;
}

/* ------------------------------------------------------ cancellation-quality */

export type ReasonGroup =
  | 'supply'
  | 'price'
  | 'payment'
  | 'patient'
  | 'data_quality'
  | 'other'
  | 'unspecified';

export interface RatingBlock {
  suppressed: boolean;
  n: number | null;
  average: number | null;
}

export interface AttendanceBlock {
  suppressed: boolean;
  completed_sessions: number | null;
  attended_rate: Rate | null;
}

export type CancellationSummary =
  | { suppressed: true; submitted: null }
  | {
      suppressed: false;
      submitted: number;
      completed: number;
      canceled: number;
      failed: number;
      lost: number;
      lost_rate: Rate;
      canceled_rate: Rate;
      failed_rate: Rate;
      lost_value?: number;
    };

export interface ReasonRow {
  reason?: string;
  group: ReasonGroup;
  suppressed: boolean;
  count: number | null;
  share_of_lost: Rate | null;
  lost_value?: number;
}

export type DriverDimensionName =
  | 'channel'
  | 'reservation_source'
  | 'payment_method'
  | 'city'
  | 'category'
  | 'package'
  | 'price_band'
  | 'lead_time'
  | 'sessions'
  | 'coupon'
  | 'patient';

export type DriverSegment =
  | {
      segment: string;
      suppressed: true;
      n: null;
      lost: null;
      loss_rate: null;
      lift: null;
      vs_rest: null;
    }
  | {
      segment: string;
      suppressed: false;
      n: number;
      lost: number;
      loss_rate: Rate;
      lift: number | null;
      vs_rest: CompareResult;
    };

export interface DriverDimension {
  dimension: DriverDimensionName;
  effect_size: number | null;
  strongest_segment: { segment: string; lift: number } | null;
  segments: DriverSegment[];
}

export interface DailyLossDay {
  date: string;
  submitted: number;
  lost: number;
  loss_rate: number;
  expected_low: number;
  expected_high: number;
  flag: 'high' | 'low' | null;
}

export type DoctorScore =
  | { doctor_id: number; suppressed: true; bookings: null }
  | {
      doctor_id: number;
      suppressed: false;
      bookings: number;
      completed: number;
      lost: number;
      loss_rate: Rate;
      vs_other_doctors: CompareResult;
      flag: 'worse' | 'better' | null;
      rework_rate: Rate;
      doctor_rating: RatingBlock;
      evaluation_rating: RatingBlock;
      attendance: AttendanceBlock;
    };

export interface CancellationQualityResponse {
  period: InsightsPeriod;
  filters: InsightsFilters;
  definitions: Record<string, string>;
  summary: CancellationSummary;
  by_reason: ReasonRow[];
  by_reason_group: ReasonRow[];
  drivers:
    | { suppressed: true; ranking: []; dimensions: [] }
    | {
        suppressed: false;
        ranking: Array<{
          dimension: DriverDimensionName;
          effect_size: number | null;
          strongest_segment: { segment: string; lift: number } | null;
        }>;
        dimensions: DriverDimension[];
      };
  daily:
    | { suppressed: true; days: []; alerts: [] }
    | {
        suppressed: false;
        overall_loss_rate: number;
        days: DailyLossDay[];
        alerts: DailyLossDay[];
      };
  quality:
    | { suppressed: true }
    | {
        suppressed: false;
        doctor_rating: RatingBlock;
        reservation_rating: RatingBlock;
        evaluation_rating: RatingBlock;
        low_doctor_rating_share: Rate | null;
        rework_rate: Rate;
        attendance: AttendanceBlock;
      };
  doctors:
    | { suppressed: true; scorecard: []; weakest: [] }
    | {
        suppressed: false;
        overall_loss_rate: Rate;
        scorecard: DoctorScore[];
        weakest: Array<{
          doctor_id: number;
          bookings: number;
          loss_rate: Rate;
          difference_vs_others: number;
        }>;
      };
}

/* ---------------------------------------------------------- capacity-demand */

export interface CapacitySupply {
  registered_active_doctors: number;
  working_doctors: number;
  avg_sessions_per_working_doctor_week: number | null;
  p80_sessions_per_working_doctor_week: number | null;
  capacity_proxy_sessions_per_week: number | null;
}

export interface CapacityForecastWeek {
  week_start: string;
  mean: number;
  low80: number;
  high80: number;
  booked_so_far: number;
  capacity_proxy: number | null;
  p_shortfall: number | null;
  expected_gap: number | null;
}

export type RiskLevel = 'high' | 'medium' | 'low' | 'unknown';

export type CapacityCity =
  | {
      city_id: string;
      suppressed: true;
      demand: { total_sessions: null; weekly_mean: null };
      supply: CapacitySupply;
      assignment_backlog: number;
      forecast: [];
      risk: 'unknown';
    }
  | {
      city_id: string;
      suppressed: false;
      demand: {
        history_weekly: Record<string, number>;
        total_sessions: number;
        weekly_mean: number;
        recent_weekly_mean: number;
        served_sessions: number;
        unmet_sessions: number;
        unmet_share: number;
      };
      supply: CapacitySupply;
      demand_to_capacity: number | null;
      assignment_backlog: number;
      forecast: CapacityForecastWeek[];
      risk: RiskLevel;
    };

export interface CapacityCategoryRow {
  city_id: string;
  category_id: string;
  total_sessions: number;
  weekly_mean: number;
  recent_weekly_mean: number;
  eligible_doctors: number;
  no_eligible_doctors: boolean;
  recent_sessions_per_eligible_doctor: number | null;
  next_week_forecast: {
    week_start: string;
    mean: number;
    low80: number;
    high80: number;
  } | null;
}

export interface CapacityDemandResponse {
  as_of: string;
  history: { weeks: number; week_starts: string[]; note: string };
  horizon: { weeks: number; week_starts: string[] };
  filters: { city_id: number | null };
  definitions: Record<string, string>;
  cities: CapacityCity[];
  categories: CapacityCategoryRow[];
}
