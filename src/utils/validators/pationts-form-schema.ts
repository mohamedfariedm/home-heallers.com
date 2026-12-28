import { z } from 'zod';
import { isValidIdentityNumber, STATED_IDENTITY_TYPES } from '@/utils/identity';

export const pationtFormSchema = z.object({
  name: z.object({
    en: z.string().min(1, { message: "English permission name is required" }),
    ar: z.string().min(1, { message: "Arabic permission name is required" }),
  }),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  password: z.string().optional(),
  mobile: z
    .string()
    .min(1, 'Mobile number is required')
    .refine(
      (val) => {
        const digits = String(val || '').replace(/\D/g, '');
        // Reject all-zero placeholders like 0500000000 / 0000000000
        if (!digits) return false;
        if (/^0+$/.test(digits)) return false;
        if (/^05?0+$/.test(digits)) return false;
        return true;
      },
      {
        message:
          'The mobile looks like a placeholder number. Enter the real mobile number.',
      }
    ),
  code: z.string().optional(),
  date_of_birth: z.string().min(1, 'Date of birth is required'),
  blood_group: z.string().optional(),
  languages_spoken: z.string().min(1, 'Language is required'),
  national_id: z.string().optional().or(z.literal('')),
  national_id_type: z.enum(STATED_IDENTITY_TYPES).optional(),
  nickname: z.string().optional(),
  gender: z.string().min(1, 'Gender is required'),
  insurance_id: z.string().optional(),
  insurance_company: z.string().optional(),
  nationality_id: z.union([z.number(), z.string()]).optional(),
  country_id: z.union([z.number(), z.string()]).optional(),
  city_id: z.union([z.number(), z.string()]).optional(),
}).refine((data) => isValidIdentityNumber(data.national_id, data.national_id_type), {
  path: ['national_id'],
  message:
    'The ID number does not match the ID type, or looks like a placeholder',
});

export type PationtsFormInput = z.infer<typeof pationtFormSchema>;