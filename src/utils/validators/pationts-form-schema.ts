import { z } from 'zod';
import { validateNationalIdByType, type NationalIdType } from '@/utils/national-id';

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
  national_id_type: z.enum(['national_id', 'iqama', 'visa']).optional().or(z.literal('')),
  nickname: z.string().optional(),
  gender: z.string().min(1, 'Gender is required'),
  insurance_id: z.string().optional(),
  insurance_company: z.string().optional(),
  nationality_id: z.union([z.number(), z.string()]).optional(),
  country_id: z.union([z.number(), z.string()]).optional(),
  city_id: z.union([z.number(), z.string()]).optional(),
}).superRefine((data, ctx) => {
  if (!data.national_id || !String(data.national_id).trim()) return;
  const isSaudi = Number(data.nationality_id) === 1;
  const error = validateNationalIdByType(
    String(data.national_id),
    (data.national_id_type || null) as NationalIdType | null,
    Number.isFinite(Number(data.nationality_id)) ? isSaudi : null
  );
  if (error) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: error,
      path: ['national_id'],
    });
  }
});

export type PationtsFormInput = z.infer<typeof pationtFormSchema>;