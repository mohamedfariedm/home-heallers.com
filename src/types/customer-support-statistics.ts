/** Shared leads summary (aggregates endpoint) */
export interface LeadsSummary {
  total_leads: number;
  qualified_leads: number;
  /** Percentage 0–100 scale with 2 decimals (e.g. 0.26 = 0.26%) */
  lead_quality_rate: number;
}

/** Customer supports — lead quality per campaign */
export interface LeadQualityBySourceCampaign {
  source_campaign: string | null;
  total_leads: number;
  qualified_leads: number;
  lead_quality_rate: number;
  link: string;
}

/** Customer supports — successful leads ÷ all leads, per campaign */
export interface CostRatioBySourceCampaign {
  source_campaign: string | null;
  total_leads: number;
  success_leads: number;
  /** Percentage 0–100 scale with 2 decimals */
  cost_ratio: number;
  /** Opens the successful leads of the campaign */
  link: string;
}

/** Customer supports — qualification answer bucket */
export interface LeadsQualificationAnswerBucket {
  answer: 'yes' | 'no';
  count: number;
  link: string;
}

/** Customer supports — per-question qualification stats */
export interface LeadsQualificationStatItem {
  key: string;
  label: string;
  by_answer: LeadsQualificationAnswerBucket[];
}

/** Customer supports — statistics block */
export interface CustomerSupportStatistics {
  total: number;
  by_status: Array<{ status: string | null; count: number; link: string }>;
  clients_with_mobile_and_reservation: number;
  clients_with_mobile_and_multiple_reservations?: number;
  by_source_campaign?: Array<{
    source_campaign: string | null;
    count: number;
    link: string;
  }>;
  lead_quality_by_source_campaign?: LeadQualityBySourceCampaign[];
  /** Additive — hide if missing */
  cost_ratio_by_source_campaign?: CostRatioBySourceCampaign[];
  by_leads_qualification?: LeadsQualificationStatItem[];
  by_communication_channel?: Array<{
    communication_channel: string;
    count: number;
    link: string;
  }>;
  by_offer?: Array<{ offer: string | null; count: number; link: string }>;
  by_city?: Array<{ city: string | null; count: number; link: string }>;
  by_state?: Array<{ state: string | null; count: number; link: string }>;
  /** Grouped by rework count (all filtered leads) */
  by_rework?: Array<{ rework: number; count: number; link: string }>;
  /** Grouped by communication_times — booked leads only (has reservation) */
  by_communication_times?: Array<{
    communication_times: number;
    count: number;
    link: string;
  }>;
  leads?: LeadsSummary & { total_link?: string; qualified_link?: string };
  /** Lists behind the cards that have no bucket link of their own */
  links?: Partial<
    Record<
      | 'total'
      | 'new'
      | 'success'
      | 'failed'
      | 'followed_up'
      | 'first_response'
      | 'unknown_source'
      | 'unknown_channel'
      | 'phone_bookings'
      | 'phone_multiple_bookings',
      string
    >
  >;
  followed_up_count?: number;
  /** New Backend dashboard metrics (additive) */
  by_failure_reason?: import('./dashboard-statistics').FailureReasonStat[];
  follow_up_aging?: import('./dashboard-statistics').FollowUpAgingStat;
  unset_status_count?: number;
  by_agent?: import('./dashboard-statistics').AgentPerformanceStat[];
  converted_via_lead?: import('./dashboard-statistics').ConvertedViaLeadStat;
  offer_conversion?: import('./dashboard-statistics').OfferConversionStat[];
  /** Additive — hide if missing */
  follow_up_rate?: number;
  new_aging_avg_hours?: number;
  first_response_time_avg_minutes?: number;
}

