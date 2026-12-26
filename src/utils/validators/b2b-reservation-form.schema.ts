import { z } from 'zod';
import { alternativePhonesSchema } from './alternative-phones.schema';

export const b2bReservationFormSchema = z.object({
  center_id: z.string().min(1, 'Center is required'),
  service_id: z.string().min(1, 'Service is required'),
  doctor_id: z.string().optional().or(z.literal('')),
  patient_name: z.string().min(1, 'Patient name is required'),
  patient_national_id: z
    .string()
    .min(1, 'National ID is required')
    .regex(/^\d{10}$/, 'National ID must be 10 digits'),
  patient_mobile: z.string().min(1, 'Mobile is required'),
  alternative_phones: alternativePhonesSchema,
  notes: z.string().optional().or(z.literal('')),
  address_city_id: z.string().optional().or(z.literal('')),
  address_state_id: z.string().optional().or(z.literal('')),
  address_text: z.string().optional().or(z.literal('')),
  dates: z
    .array(
      z.object({
        date: z.string().min(1, 'Date is required'),
        time: z.string().min(1, 'Time is required'),
      })
    )
    .min(1, 'At least one session date is required'),
});

export type B2bReservationFormInput = z.infer<typeof b2bReservationFormSchema>;
