import { z } from 'zod';
import {
  ADDITIONAL_NUMBER_MESSAGE,
  BUILDING_NUMBER_MESSAGE,
  CR_NUMBER_MESSAGE,
  NCNP_LICENSE_MESSAGE,
  POSTAL_CODE_MESSAGE,
  VAT_NUMBER_MESSAGE,
  isValidAdditionalNumber,
  isValidBuildingNumber,
  isValidCrOrLicense,
  isValidPostalCode,
  isValidVatNumber,
} from '@/utils/b2b/validators';

const optionalString = z.string().optional().or(z.literal(''));

export const centerFormSchema = z
  .object({
    name: z.object({
      en: z
        .string()
        .min(1, 'English name is required')
        .max(255, 'English name must be less than 255 characters'),
      ar: z
        .string()
        .min(1, 'Arabic name is required')
        .max(255, 'Arabic name must be less than 255 characters'),
    }),
    phone: z
      .string()
      .max(50, 'Phone must be less than 50 characters')
      .optional()
      .or(z.literal('')),
    email: z
      .string()
      .email('Invalid email address')
      .max(255)
      .optional()
      .or(z.literal('')),
    status: z.enum(['active', 'inactive']).optional(),

    code: optionalString,
    entity_type: z
      .union([
        z.enum(['medical_center', 'charity', 'insurance', 'partner']),
        z.literal(''),
      ])
      .optional(),
    legal_name: optionalString,
    vat_number: optionalString,
    cr_number: optionalString,
    building_number: optionalString,
    street: optionalString,
    district: optionalString,
    city: optionalString,
    postal_code: optionalString,
    additional_number: optionalString,
    short_address: optionalString,
    // Empty number inputs coerce to 0; fall back to the DB default of 30 instead.
    payment_terms_days: z.preprocess(
      (val) => (val === '' || val === null || val === undefined ? 30 : val),
      z.coerce.number().int().min(0).max(365)
    ),
    invoice_grouping: z
      .union([z.enum(['consolidated', 'per_patient']), z.literal('')])
      .optional(),
    billing_email: z
      .string()
      .email('Invalid billing email')
      .optional()
      .or(z.literal('')),
    finance_contact_name: optionalString,
    finance_contact_mobile: optionalString,
  })
  .superRefine((data, ctx) => {
    if (data.vat_number && !isValidVatNumber(data.vat_number)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: VAT_NUMBER_MESSAGE,
        path: ['vat_number'],
      });
    }

    if (data.cr_number) {
      const rawEntity = data.entity_type;
      const entity =
        rawEntity === 'medical_center' ||
        rawEntity === 'charity' ||
        rawEntity === 'insurance' ||
        rawEntity === 'partner'
          ? rawEntity
          : 'medical_center';
      if (!isValidCrOrLicense(data.cr_number, entity)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            entity === 'charity' ? NCNP_LICENSE_MESSAGE : CR_NUMBER_MESSAGE,
          path: ['cr_number'],
        });
      }
    }

    if (data.building_number && !isValidBuildingNumber(data.building_number)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: BUILDING_NUMBER_MESSAGE,
        path: ['building_number'],
      });
    }
    if (data.postal_code && !isValidPostalCode(data.postal_code)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: POSTAL_CODE_MESSAGE,
        path: ['postal_code'],
      });
    }
    if (
      data.additional_number &&
      !isValidAdditionalNumber(data.additional_number)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: ADDITIONAL_NUMBER_MESSAGE,
        path: ['additional_number'],
      });
    }

    if (data.code && data.code.length > 20) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Code must be at most 20 characters',
        path: ['code'],
      });
    }
  });

export type CenterFormInput = z.infer<typeof centerFormSchema>;
