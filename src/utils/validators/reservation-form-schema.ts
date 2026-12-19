import { z } from "zod"
import { isReservationLockedSource } from "@/app/shared/reservations/reservation-source"
import { validateNationalIdByType, type NationalIdType } from "@/utils/national-id"

export const reservationFormSchema = z
  .object({
    // Reservation type: 'guest' or 'existing'
    reservation_type: z.enum(["guest", "existing"]).default("guest"),

    // For existing patient reservations
    patient_id: z.string().optional(),

    // For guest reservations - patient details
    patient_name: z.string().optional(),
    // Email will be validated conditionally in superRefine (guest only)
    patient_email: z.string().optional(),
    patient_national_id: z.string().optional(),
    patient_national_id_type: z.enum(["national_id", "iqama", "visa"]).optional().or(z.literal("")),
    patient_nationality_id: z.string().optional(),
    patient_gender: z.enum(["male", "female"]).optional(),
    patient_country: z.string().optional(),
    patient_mobile: z.string().optional(),
    patient_city: z.string().optional(),
    patient_state: z.string().optional(),
    patient_date_of_birth: z.string().optional(),
    remaining_payment: z.string().optional(),
    // Common fields
    service_id: z.string().min(1, "Service is required"),
    doctor_id: z.string().optional(),
    category_id: z.string().min(1, "Category is required"),
    sessions_count: z.string().min(1, "Sessions count is required"),
    session_price: z.string().optional(),
    sub_total: z.string().min(1, "Sub total is required"),
    fees: z.string().min(1, "Fees is required"),
    fees_type: z.string().min(1, "Fees is required"),
    total_amount: z.string().min(1, "Total amount is required"),
    transaction_reference: z.string().optional(),
    status: z
      .enum(["1", "2", "3", "4", "5", "6", "8"], {
        errorMap: () => ({ message: "Status is required" }),
      })
      .default("2"),
    status_reason: z.string().optional(),
    pain_location: z.string().min(1, "Pain location is required"),
    notes: z.string().optional(),
    operation_notes: z.string().optional(),
    customer_tier: z.string().optional(),
    cc: z
      .string()
      .optional()
      .refine(
        (val) =>
          !val ||
          val === "Rework - Whatsapp" ||
          val === "Rework - Call",
        { message: "Please select a valid CC option" }
      ),
    rework: z.coerce.number().int().min(0).optional(),

    // Address fields
    address_country: z.string().min(1, "Country is required"),
    address_city: z.string().min(1, "Address city is required"),
    address_state: z.string().min(1, "Address state is required"),
    // Backend requires address_link when no address_id is present (create path).
    // Empty default used to hit `.url().optional()` as "Invalid url" — require a real Maps URL.
    address_link: z
      .string({ required_error: 'Address link (Maps) is required' })
      .trim()
      .min(1, 'Address link (Maps) is required')
      .url('Enter a valid Maps URL (e.g. https://maps.google.com/?q=...)'),

    // New fields
    paid: z.number().optional().default(0),
    source_campaign: z.string().optional(),
    reservation_source: z.string().optional(),
    center_id: z.string().optional(),

    // Lead-related fields
    lead_id: z.number().optional(),
    name: z.string().optional(),

    dates: z
      .array(
        z.object({
          date: z.string().optional(),
          time: z.string().optional(),
          // Stored data also has app/import values ("AM", "PM", "1h", "night") — keep them as-is.
          time_period: z.string().min(1).default("morning"),
          doctor_id: z.string().optional(),
          status: z
            .enum(["pending", "confirmed", "completed", "cancelled"])
            .default("pending"),
        }),
      )
      .min(1, "At least one date is required"),
  })
  .superRefine((data, ctx) => {
    // If guest reservation, require critical guest fields
    if (data.reservation_type === "guest") {
      if (!data.patient_name || data.patient_name.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Patient Name is required",
          path: ["patient_name"],
        });
      }
      if (!data.patient_email || data.patient_email.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Patient Email is required",
          path: ["patient_email"],
        });
      }
      // Validate email format only when guest and provided
      if (data.patient_email && !/^\S+@\S+\.\S+$/.test(data.patient_email)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid email",
          path: ["patient_email"],
        });
      }
      if (!data.patient_mobile || data.patient_mobile.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Mobile is required",
          path: ["patient_mobile"],
        });
      } else {
        const digits = String(data.patient_mobile).replace(/\D/g, "");
        if (/^0+$/.test(digits) || /^05?0+$/.test(digits)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              "The mobile looks like a placeholder number. Enter the real mobile number.",
            path: ["patient_mobile"],
          });
        }
      }
      if (data.patient_national_id_type === "visa" && !data.patient_nationality_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Choose the patient's nationality when the ID is a visa",
          path: ["patient_nationality_id"],
        });
      }
      // National ID is optional; validate format/placeholders only when provided
      if (data.patient_national_id && String(data.patient_national_id).trim()) {
        const error = validateNationalIdByType(
          String(data.patient_national_id),
          (data.patient_national_id_type || null) as NationalIdType | null,
          data.patient_nationality_id ? Number(data.patient_nationality_id) === 1 : null
        );
        if (error) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: error,
            path: ["patient_national_id"],
          });
        }
      }
      if (!data.patient_date_of_birth || data.patient_date_of_birth.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Date of Birth is required",
          path: ["patient_date_of_birth"],
        });
      }
      if (!data.patient_country || data.patient_country.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Country is required",
          path: ["patient_country"],
        });
      }
    }

    // If existing patient, require patient_id
    if (data.reservation_type === "existing" && !data.patient_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Patient is required",
        path: ["patient_id"],
      });
    }

    if (
      !isReservationLockedSource({ reservation_source: data.reservation_source }) &&
      (!data.transaction_reference || data.transaction_reference.trim() === "")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Transaction reference is required",
        path: ["transaction_reference"],
      });
    }

    if (!data.source_campaign || !String(data.source_campaign).trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Source campaign is required",
        path: ["source_campaign"],
      });
    }

    if (!data.address_country || !String(data.address_country).trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Country is required",
        path: ["address_country"],
      });
    }

    const statusNum = Number(data.status);
    if (statusNum === 4 || statusNum === 6) {
      if (!data.status_reason || !String(data.status_reason).trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Status reason is required when canceled or failed",
          path: ["status_reason"],
        });
      } else if (data.status_reason === "payment_timeout") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "payment_timeout is system-only and cannot be selected",
          path: ["status_reason"],
        });
      } else if (
        data.status_reason === "other" &&
        !(data.operation_notes && String(data.operation_notes).trim())
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Operation notes are required when reason is Other",
          path: ["operation_notes"],
        });
      }
    }
  })
  .refine(
    (data) => {
      // If source_campaign is "center", require center_id
      if (data.source_campaign === "center") {
        return !!data.center_id && data.center_id.trim() !== ""
      }
      return true
    },
    {
      message: "Center is required when Source Campaign is center",
      path: ["center_id"],
    },
  )

export type ReservationFormInput = z.infer<typeof reservationFormSchema>
