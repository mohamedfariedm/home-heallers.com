import type {
  GeoBilingual,
  GeoRegionBulkFields,
} from '@/types/geo-regions';

export const MAX_TITLE = 100;
export const MAX_BODY = 250;
export const MAX_PRIORITY = 1_000_000;

export interface BulkFormValues {
  notifyOn: boolean;
  pushTitle: GeoBilingual;
  pushBody: GeoBilingual;
  couponOn: boolean;
  couponId: string | null;
  priorityOn: boolean;
  priority: string;
  activeOn: boolean;
  isActive: boolean;
  expiresOn: boolean;
  /** When `expiresOn`, true clears the expiry on every selected region. */
  noExpiry: boolean;
  expiresAt: Date | null;
}

export const EMPTY_BULK_FORM: BulkFormValues = {
  notifyOn: false,
  pushTitle: { ar: '', en: '' },
  pushBody: { ar: '', en: '' },
  couponOn: false,
  couponId: null,
  priorityOn: false,
  priority: '100',
  activeOn: false,
  isActive: true,
  expiresOn: false,
  noExpiry: false,
  expiresAt: null,
};

export type BulkErrorCode =
  | 'none_selected'
  | 'required'
  | 'too_long'
  | 'priority_invalid'
  | 'expires_future'
  | 'expires_required'
  | 'coupon_required';

export type BulkFieldErrors = Record<string, BulkErrorCode>;

export function enabledSections(v: BulkFormValues): number {
  return [v.notifyOn, v.couponOn, v.priorityOn, v.activeOn, v.expiresOn].filter(
    Boolean
  ).length;
}

export function validateBulkForm(
  v: BulkFormValues,
  now: number = Date.now()
): BulkFieldErrors {
  const errors: BulkFieldErrors = {};

  if (enabledSections(v) === 0) errors.fields = 'none_selected';

  if (v.notifyOn) {
    (['ar', 'en'] as const).forEach((lang) => {
      const title = v.pushTitle[lang].trim();
      const body = v.pushBody[lang].trim();
      if (!title) errors[`push_title.${lang}`] = 'required';
      else if (title.length > MAX_TITLE)
        errors[`push_title.${lang}`] = 'too_long';
      if (!body) errors[`push_body.${lang}`] = 'required';
      else if (body.length > MAX_BODY) errors[`push_body.${lang}`] = 'too_long';
    });
  }

  // A region always needs a coupon: it can be replaced, never cleared.
  if (v.couponOn && !v.couponId) errors.market_coupon_id = 'coupon_required';

  if (v.priorityOn) {
    const n = Number(v.priority);
    if (
      v.priority.trim() === '' ||
      !Number.isInteger(n) ||
      n < 0 ||
      n > MAX_PRIORITY
    ) {
      errors.priority = 'priority_invalid';
    }
  }

  if (v.expiresOn && !v.noExpiry) {
    if (!v.expiresAt) errors.expires_at = 'expires_required';
    else if (v.expiresAt.getTime() <= now) errors.expires_at = 'expires_future';
  }

  return errors;
}

/** Only the sections the admin switched on are sent; the rest stay untouched. */
export function buildBulkFields(v: BulkFormValues): GeoRegionBulkFields {
  const fields: GeoRegionBulkFields = {};
  if (v.notifyOn) {
    fields.push_title = {
      ar: v.pushTitle.ar.trim(),
      en: v.pushTitle.en.trim(),
    };
    fields.push_body = { ar: v.pushBody.ar.trim(), en: v.pushBody.en.trim() };
  }
  if (v.couponOn && v.couponId) fields.market_coupon_id = v.couponId;
  if (v.priorityOn) fields.priority = Number(v.priority);
  if (v.activeOn) fields.is_active = v.isActive;
  if (v.expiresOn) {
    fields.expires_at =
      v.noExpiry || !v.expiresAt ? null : v.expiresAt.toISOString();
  }
  return fields;
}

/**
 * Map the server's 422 `errors` (`fields.push_title.ar` …) to the form keys.
 * Anything we cannot place next to a field is returned as `general`.
 */
export function mapServerBulkErrors(serverErrors: unknown): {
  fieldMessages: Record<string, string>;
  general: string | null;
} {
  const fieldMessages: Record<string, string> = {};
  let general: string | null = null;
  if (!serverErrors || typeof serverErrors !== 'object')
    return { fieldMessages, general };

  Object.entries<any>(serverErrors as Record<string, unknown>).forEach(
    ([field, msgs]) => {
      const first = Array.isArray(msgs) ? msgs[0] : msgs;
      if (!first) return;
      const key = field.replace(/^fields\./, '');
      if (
        key === 'fields' ||
        key === 'ids' ||
        key.startsWith('filters') ||
        key === 'expected_total'
      ) {
        general = general ?? String(first);
        return;
      }
      if (!fieldMessages[key]) fieldMessages[key] = String(first);
    }
  );
  return { fieldMessages, general };
}
