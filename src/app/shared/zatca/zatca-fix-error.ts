import {
  isValidIdentityNumber,
  normalizeIdentityNumber,
  type StatedIdentityType,
} from '@/utils/identity';
import type { ZatcaFixErrorItem, ZatcaFixErrorPayload } from '@/types/zatca';
import {
  normalizeNationalId as normalizeSharedNationalId,
  toEnglishDigits as toSharedEnglishDigits,
  validateNationalIdByType,
  type NationalIdType,
} from '@/utils/national-id';

export type { NationalIdType };

type AxiosLikeError = {
  message?: string;
  response?: {
    status?: number;
    data?: {
      success?: boolean;
      message?: string;
      message_en?: string;
      errors?: unknown;
      data?: ZatcaFixErrorPayload['data'];
    };
  };
};

export function toEnglishDigits(value: string): string {
  return toSharedEnglishDigits(value);
}

export function normalizeNationalId(value: string): string {
  return normalizeSharedNationalId(value);
}

export function validateNationalId(
  raw: string,
  isSaudi: boolean | null,
  type: StatedIdentityType = ''
): string | null {
  if (type && isSaudi !== true) {
    return normalizeIdentityNumber(raw) && isValidIdentityNumber(raw, type)
      ? null
      : 'الرقم غير صحيح أو لا يطابق نوع الهوية المختار';
  }
  const id = normalizeNationalId(raw);

  if (type === 'visa') {
    return validateNationalIdByType(raw, 'visa', isSaudi);
  }

  if (!/^\d{10}$/.test(id)) {
    return 'رقم الهوية / الإقامة يجب أن يتكون من 10 أرقام';
  }
  if (isSaudi === true && !id.startsWith('1')) {
    return 'الهوية السعودية يجب أن تكون 10 أرقام وتبدأ بـ 1';
  }
  if (isSaudi === false && !id.startsWith('2')) {
    return 'رقم الإقامة يجب أن يكون 10 أرقام ويبدأ بـ 2';
  }
  if (isSaudi == null && !/^[12]\d{9}$/.test(id)) {
    return 'رقم الهوية يجب أن يبدأ بـ 1 للسعوديين أو 2 لغير السعوديين';
  }
  return validateNationalIdByType(raw, isSaudi ? 'national_id' : isSaudi === false ? 'iqama' : null, isSaudi);
}

export function getZatcaErrorMessage(err: unknown): string {
  const axiosErr = err as AxiosLikeError;
  const data = axiosErr.response?.data;
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (typeof data?.message_en === 'string' && data.message_en.trim()) {
    return data.message_en;
  }
  if (typeof axiosErr.message === 'string' && axiosErr.message.trim()) {
    return axiosErr.message;
  }
  return 'حدث خطأ غير متوقع';
}

function isFixErrorItem(value: unknown): value is ZatcaFixErrorItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as ZatcaFixErrorItem;
  return typeof item.message === 'string' && item.message.length > 0;
}

export function parseZatcaValidationError(
  err: unknown
): ZatcaFixErrorPayload | null {
  const axiosErr = err as AxiosLikeError;
  if (axiosErr.response?.status !== 422) return null;
  const body = axiosErr.response.data;
  if (!body || !Array.isArray(body.errors) || body.errors.length === 0) {
    return null;
  }
  const errors = body.errors.filter(isFixErrorItem);
  if (errors.length === 0) return null;

  return {
    success: body.success ?? false,
    message:
      (typeof body.message === 'string' && body.message) ||
      errors[0].message,
    message_en: body.message_en,
    errors,
    data: body.data ?? null,
  };
}

export function isZatcaValidationError(err: unknown): boolean {
  return parseZatcaValidationError(err) != null;
}

export function collectFixFields(
  payload: ZatcaFixErrorPayload
): string[] {
  const fromData = payload.data?.fix_fields ?? [];
  const fromErrors = payload.errors.map((item) => item.fix_field);
  const merged = [...fromData, ...fromErrors];
  const unique: string[] = [];
  for (const field of merged) {
    if (typeof field !== 'string' || field.length === 0) continue;
    if (unique.includes(field)) continue;
    unique.push(field);
  }
  return unique;
}

export function canEditClient(permissions: string[]): boolean {
  return permissions.includes('patients') || permissions.includes('clients');
}

export type NationalityHint = 'likely_non_saudi' | 'likely_saudi' | null;

const LIKELY_NON_SAUDI_HINT =
  'رقم الهوية رقم إقامة والفاتورة 15% — غالباً العميل غير سعودي. غيّر الجنسية بدلاً من تعديل الفاتورة.';
const LIKELY_SAUDI_HINT = 'غالباً العميل سعودي. حدّد الجنسية سعودي.';

export function nationalityHintText(hint: NationalityHint): string | null {
  if (hint === 'likely_non_saudi') return LIKELY_NON_SAUDI_HINT;
  if (hint === 'likely_saudi') return LIKELY_SAUDI_HINT;
  return null;
}

function combinedMessage(item: ZatcaFixErrorItem | undefined): string {
  if (!item) return '';
  return `${item.message ?? ''} ${item.message_en ?? ''}`;
}

export function detectNationalityHint(
  payload: ZatcaFixErrorPayload
): NationalityHint {
  const mismatch = payload.errors.find(
    (item) => item.code === 'ZATCA_TAX_NATIONALITY_MISMATCH'
  );
  const invalidId = payload.errors.find(
    (item) => item.code === 'ZATCA_INVALID_BUYER_ID'
  );
  if (!mismatch || !invalidId) return null;

  const mismatchText = combinedMessage(mismatch);
  const idText = combinedMessage(invalidId);

  const saudiWith15 =
    /مسجل سعودي/.test(mismatchText) ||
    /registered as Saudi/i.test(mismatchText);
  const idStartsWith2 =
    /يبدأ بـ 2/.test(idText) ||
    /starts with 2/i.test(idText) ||
    /iqama/i.test(idText);

  const nonSaudiWithZero =
    /غير مسجل سعودي/.test(mismatchText) ||
    /not registered as Saudi/i.test(mismatchText);
  const idStartsWith1 =
    /يبدأ بـ 1/.test(idText) ||
    /starts with 1/i.test(idText) ||
    /national ID/i.test(idText);

  if (saudiWith15 && idStartsWith2) return 'likely_non_saudi';
  if (nonSaudiWithZero && idStartsWith1) return 'likely_saudi';
  return null;
}
