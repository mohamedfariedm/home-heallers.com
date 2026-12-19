export type NationalIdType = 'national_id' | 'iqama' | 'visa';

const ARABIC_DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export const NATIONAL_ID_TYPE_OPTIONS: Array<{ value: NationalIdType; label: string }> = [
  { value: 'national_id', label: 'National ID' },
  { value: 'iqama', label: 'Iqama' },
  { value: 'visa', label: 'Visa' },
];

export function toEnglishDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_DIGIT_MAP[digit] ?? digit);
}

export function normalizeNationalId(value: string): string {
  return toEnglishDigits(value).replace(/\s+/g, '');
}

export function inferNationalIdType(value: string): NationalIdType | null {
  const digits = normalizeNationalId(value).replace(/\D/g, '');
  if (digits.startsWith('1')) return 'national_id';
  if (digits.startsWith('2')) return 'iqama';
  return null;
}

export function isPlaceholderNationalId(value: string): boolean {
  const digits = normalizeNationalId(value).replace(/\D/g, '');
  if (!digits) return false;
  if (/^(\d)\1+$/.test(digits)) return true;
  return (
    '01234567890'.includes(digits) ||
    '09876543210'.includes(digits) ||
    '12345678901234567890'.includes(digits)
  );
}

export function validateNationalIdByType(
  raw: string,
  type?: NationalIdType | '' | null,
  isSaudi?: boolean | null
): string | null {
  const id = normalizeNationalId(raw);
  if (!id) return null;

  const digits = id.replace(/\D/g, '');
  const resolved = type || inferNationalIdType(digits);

  if (resolved === 'visa') {
    if (!/^\d{10}$/.test(digits)) {
      return 'Visa number must be 10 digits';
    }
    if (isSaudi === true) {
      return 'A visa cannot be saved on a patient registered as Saudi. Correct the nationality first.';
    }
  } else if (resolved === 'national_id') {
    if (!/^1\d{9}$/.test(digits)) {
      return 'Saudi National ID must be 10 digits and start with 1';
    }
  } else if (resolved === 'iqama') {
    if (!/^2\d{9}$/.test(digits)) {
      return 'Iqama must be 10 digits and start with 2';
    }
  } else if (!/^[12]\d{9}$/.test(digits)) {
    return 'National ID must be a valid 10-digit Saudi ID/Iqama, or choose Visa';
  }

  if (isPlaceholderNationalId(digits)) {
    return 'National ID looks like a placeholder. Leave it empty when unknown.';
  }

  return null;
}
