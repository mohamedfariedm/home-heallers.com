import type { CenterEntityType } from '@/types/b2b';

/** Saudi VAT: exactly 15 digits, starts and ends with 3. */
export function isValidVatNumber(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^3\d{13}3$/.test(value.trim());
}

/** Commercial registration: 10 digits. */
export function isValidCrNumber(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^\d{10}$/.test(value.trim());
}

/**
 * CR / license validation:
 * - charity → NCNP license: non-empty, up to 20 chars (digits preferred)
 * - others → 10-digit CR
 */
export function isValidCrOrLicense(
  value: string | null | undefined,
  entityType: CenterEntityType | null | undefined
): boolean {
  if (!value?.trim()) return false;
  if (entityType === 'charity') {
    return /^[A-Za-z0-9-]{1,20}$/.test(value.trim());
  }
  return isValidCrNumber(value);
}

export function isValidBuildingNumber(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^\d{4}$/.test(value.trim());
}

export function isValidPostalCode(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^\d{5}$/.test(value.trim());
}

export function isValidAdditionalNumber(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^\d{4}$/.test(value.trim());
}

export function isValidCenterCode(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length >= 1 && trimmed.length <= 20;
}

export const VAT_NUMBER_MESSAGE =
  'VAT number must be 15 digits, starting and ending with 3';
export const CR_NUMBER_MESSAGE = 'CR number must be exactly 10 digits';
export const NCNP_LICENSE_MESSAGE =
  'NCNP license number is required (up to 20 alphanumeric characters)';
export const BUILDING_NUMBER_MESSAGE = 'Building number must be exactly 4 digits';
export const POSTAL_CODE_MESSAGE = 'Postal code must be exactly 5 digits';
export const ADDITIONAL_NUMBER_MESSAGE =
  'Additional number must be exactly 4 digits';

export function crFieldLabel(entityType: CenterEntityType | null | undefined): string {
  return entityType === 'charity' ? 'NCNP license number' : 'CR number';
}
