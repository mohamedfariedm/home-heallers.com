/** Kind of document whose number is in `national_id`. */
export type IdentityType = 'national_id' | 'iqama' | 'visa' | 'gcc_id' | 'passport';

/** The only types staff must pick; a Saudi ID or an iqama is recognised by its number. */
export const STATED_IDENTITY_TYPES = ['', 'passport', 'gcc_id', 'visa'] as const;
export type StatedIdentityType = (typeof STATED_IDENTITY_TYPES)[number];

export const IDENTITY_TYPE_OPTIONS: { value: StatedIdentityType; label: string }[] = [
  { value: '', label: 'Saudi ID / Iqama' },
  { value: 'passport', label: 'Passport' },
  { value: 'gcc_id', label: 'GCC ID' },
  { value: 'visa', label: 'Visa' },
];

const TYPE_LABELS: Record<IdentityType, string> = {
  national_id: 'National ID',
  iqama: 'Iqama',
  visa: 'Visa',
  gcc_id: 'GCC ID',
  passport: 'Passport',
};

export function identityTypeLabel(type?: string | null): string {
  return TYPE_LABELS[type as IdentityType] ?? '';
}

export function statedIdentityType(type?: string | null): StatedIdentityType {
  return STATED_IDENTITY_TYPES.find((stated) => stated === type) ?? '';
}

/** Latin digits, no spaces or dashes, upper case — the form the backend stores. */
export function normalizeIdentityNumber(value?: string | null): string {
  return String(value ?? '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s-]+/g, '')
    .toUpperCase();
}

/** An empty number is valid here: whether it is required is up to each form. */
export function isValidIdentityNumber(value?: string | null, type?: string | null): boolean {
  const number = normalizeIdentityNumber(value);
  if (!number) return true;
  if (/^(\d)\1+$/.test(number) || number === '1234567890') return false;
  if (type === 'passport') return /^(?=.*\d)[A-Z0-9]{5,20}$/.test(number);
  if (type === 'visa') return /^\d{10}$/.test(number);
  if (type === 'gcc_id') return /^\d{6,15}$/.test(number);
  return /^[12]\d{9}$/.test(number);
}
