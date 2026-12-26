import { z } from 'zod';

const isPhone = (value: string) => {
  const text = value.trim();
  if (!text) return true;
  const digits = text.match(/[\d٠-٩۰-۹]/g)?.length ?? 0;
  return /^\+?[\d٠-٩۰-۹\s\-()]+$/.test(text) && digits >= 7 && digits <= 20;
};

/** null means the API hid the numbers from this user. */
export const alternativePhonesSchema = z
  .array(z.string().refine(isPhone, 'Enter a valid phone number'))
  .nullish();

/** Start value of a form: the saved numbers, or null when they are hidden. */
export const initialAlternativePhones = (
  record: { alternative_phones?: string[] | null } | null | undefined
): string[] | null => (record ? record.alternative_phones ?? null : []);

/** Hidden numbers are left out of the request, so saving never erases them. */
export const alternativePhonesPayload = (
  phones: string[] | null | undefined
): { alternative_phones?: string[] } =>
  phones
    ? {
        alternative_phones: phones
          .map((phone) => phone.trim())
          .filter(Boolean),
      }
    : {};
