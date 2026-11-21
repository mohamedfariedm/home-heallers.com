import type { CenterFormInput } from '@/utils/validators/center-form.schema';

function emptyToUndefined(value?: string | null) {
  if (value == null || value === '') return undefined;
  return value;
}

function emptyToNull(value?: string | null) {
  if (value == null || value === '') return null;
  return value;
}

export type BuildCenterRequestBodyOptions = {
  isUpdate?: boolean;
  hasB2bReservations?: boolean;
};

/**
 * Build create/update center API payload.
 * On create, cleared optional text fields are omitted.
 * On update, cleared optional text fields are sent as null so the backend clears them.
 * Code is not cleared when the center already has B2B reservations.
 */
export function buildCenterRequestBody(
  data: CenterFormInput,
  options: BuildCenterRequestBodyOptions = {}
) {
  const isUpdate = !!options.isUpdate;
  const optionalText = isUpdate ? emptyToNull : emptyToUndefined;

  let code: string | null | undefined;
  if (isUpdate && options.hasB2bReservations) {
    // Locked: omit when empty so the existing code is kept.
    code = emptyToUndefined(data.code);
  } else {
    code = optionalText(data.code);
  }

  return {
    name: data.name,
    phone: optionalText(data.phone),
    email: optionalText(data.email),
    status: data.status || 'active',
    code,
    entity_type: optionalText(data.entity_type as string),
    legal_name: optionalText(data.legal_name),
    vat_number: optionalText(data.vat_number),
    cr_number: optionalText(data.cr_number),
    building_number: optionalText(data.building_number),
    street: optionalText(data.street),
    district: optionalText(data.district),
    city: optionalText(data.city),
    postal_code: optionalText(data.postal_code),
    additional_number: optionalText(data.additional_number),
    short_address: optionalText(data.short_address),
    payment_terms_days: data.payment_terms_days ?? 30,
    invoice_grouping:
      emptyToUndefined(data.invoice_grouping as string) || 'consolidated',
    billing_email: optionalText(data.billing_email),
    finance_contact_name: optionalText(data.finance_contact_name),
    finance_contact_mobile: optionalText(data.finance_contact_mobile),
  };
}
