export type GeoLang = 'ar' | 'en';

export interface GeoBilingual {
  ar: string;
  en: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export type GeoRegionStatus = 'active' | 'inactive' | 'expired';

export type GeoCouponStatus =
  | 'none'
  | 'ok'
  | 'inactive'
  | 'not_started'
  | 'expired'
  | 'exhausted';

export interface GeoRegionCoupon {
  id: string;
  code: string;
  name: Partial<GeoBilingual> | string | null;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
}

export interface GeoRegion {
  id: number;
  country_id: number | null;
  country?: { id: number; name: Partial<GeoBilingual> | string } | null;
  name: GeoBilingual;
  push_title: GeoBilingual;
  push_body: GeoBilingual;
  points: GeoPoint[];
  polygon?: number[][];
  bounds?: {
    min_lat: number;
    max_lat: number;
    min_lng: number;
    max_lng: number;
  } | null;
  priority: number;
  is_active: boolean;
  expires_at: string | null;
  status: GeoRegionStatus;
  market_coupon_id: string | null;
  coupon: GeoRegionCoupon | null;
  coupon_status: GeoCouponStatus;
  visits_count: number;
  sent_count: number;
  created_at: string;
  updated_at: string;
}

export interface GeoRegionPayload {
  name: GeoBilingual;
  push_title: GeoBilingual;
  push_body: GeoBilingual;
  points: GeoPoint[];
  priority: number;
  /** Required by the API: every region keeps a coupon. */
  market_coupon_id: string;
  is_active: boolean;
  expires_at: string | null;
}

/**
 * Fields an admin can change on many regions at once. Shape (`points`), the
 * internal `name` and the country are intentionally not part of it.
 * A key that is absent is left untouched on the server.
 */
export interface GeoRegionBulkFields {
  push_title?: GeoBilingual;
  push_body?: GeoBilingual;
  priority?: number;
  /** A region always keeps a coupon: it can be replaced, never cleared. */
  market_coupon_id?: string;
  is_active?: boolean;
  expires_at?: string | null;
}

export interface GeoRegionListFilters {
  search?: string;
  status?: string;
  country_id?: string | number;
}

export type GeoRegionBulkPayload =
  | { ids: number[]; fields: GeoRegionBulkFields }
  | {
      filters: GeoRegionListFilters;
      exclude_ids?: number[];
      expected_total?: number;
      fields: GeoRegionBulkFields;
    };

export type GeoBulkFailureReason = 'expired' | 'not_found' | string;

export interface GeoRegionBulkFailure {
  id: number;
  reason: GeoBulkFailureReason;
  message?: Partial<GeoBilingual> | string | null;
}

export interface GeoRegionBulkResult {
  matched: number;
  updated: number;
  skipped: number;
  failed: number;
  failures: GeoRegionBulkFailure[];
}

export type GeoVisitStatus ='pending' | 'sent' | 'skipped' | 'failed';

export type GeoSkipReason =
  | 'daily_cap'
  | 'lower_priority'
  | 'region_inactive'
  | 'coupon_unavailable';

export interface GeoRegionVisit {
  id: number;
  client: {
    id: number;
    name: string | Partial<GeoBilingual> | null;
    mobile: string | null;
  } | null;
  day: string;
  entered_at: string | null;
  status: GeoVisitStatus;
  skip_reason: GeoSkipReason | null;
  notified_at: string | null;
  created_at: string;
}

export interface PaginatedMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}
