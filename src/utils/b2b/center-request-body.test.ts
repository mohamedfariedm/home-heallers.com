import { describe, expect, it } from 'vitest';
import { buildCenterRequestBody } from './center-request-body';
import type { CenterFormInput } from '@/utils/validators/center-form.schema';
import { centerFormSchema } from '@/utils/validators/center-form.schema';

function baseForm(
  overrides: Partial<CenterFormInput> = {}
): CenterFormInput {
  return {
    name: { en: 'Center', ar: 'مركز' },
    phone: '',
    email: '',
    status: 'active',
    code: 'CTR01',
    entity_type: 'medical_center',
    legal_name: 'Legal',
    vat_number: '300000000000003',
    cr_number: '4031281879',
    building_number: '1234',
    street: 'King Fahd',
    district: 'Olaya',
    city: 'Riyadh',
    postal_code: '12345',
    additional_number: '5678',
    short_address: '',
    payment_terms_days: 30,
    invoice_grouping: 'consolidated',
    billing_email: 'bill@example.com',
    finance_contact_name: 'Finance',
    finance_contact_mobile: '0500000000',
    ...overrides,
  };
}

describe('buildCenterRequestBody', () => {
  it('omits cleared optional text fields on create', () => {
    const body = buildCenterRequestBody(
      baseForm({
        billing_email: '',
        finance_contact_mobile: '',
        phone: '',
      }),
      { isUpdate: false }
    );

    expect(body.billing_email).toBeUndefined();
    expect(body.finance_contact_mobile).toBeUndefined();
    expect(body.phone).toBeUndefined();
    expect('billing_email' in body && body.billing_email === undefined).toBe(
      true
    );
  });

  it('sends null for cleared optional text fields on update', () => {
    const body = buildCenterRequestBody(
      baseForm({
        billing_email: '',
        finance_contact_mobile: '',
        finance_contact_name: '',
        legal_name: '',
      }),
      { isUpdate: true }
    );

    expect(body.billing_email).toBeNull();
    expect(body.finance_contact_mobile).toBeNull();
    expect(body.finance_contact_name).toBeNull();
    expect(body.legal_name).toBeNull();
  });

  it('does not clear code with null when has B2B reservations', () => {
    const cleared = buildCenterRequestBody(
      baseForm({ code: '' }),
      { isUpdate: true, hasB2bReservations: true }
    );
    expect(cleared.code).toBeUndefined();

    const kept = buildCenterRequestBody(
      baseForm({ code: 'CTR01' }),
      { isUpdate: true, hasB2bReservations: true }
    );
    expect(kept.code).toBe('CTR01');
  });

  it('allows clearing code on update when no B2B reservations', () => {
    const body = buildCenterRequestBody(
      baseForm({ code: '' }),
      { isUpdate: true, hasB2bReservations: false }
    );
    expect(body.code).toBeNull();
  });

  it('defaults payment_terms_days to 30 when missing', () => {
    const body = buildCenterRequestBody(
      baseForm({ payment_terms_days: undefined }),
      { isUpdate: false }
    );
    expect(body.payment_terms_days).toBe(30);
  });
});

describe('centerFormSchema payment_terms_days', () => {
  it('falls back to 30 for empty input instead of coercing to 0', () => {
    const parsed = centerFormSchema.parse({
      name: { en: 'Center', ar: 'مركز' },
      payment_terms_days: '',
    });
    expect(parsed.payment_terms_days).toBe(30);
  });

  it('keeps an explicit 0', () => {
    const parsed = centerFormSchema.parse({
      name: { en: 'Center', ar: 'مركز' },
      payment_terms_days: 0,
    });
    expect(parsed.payment_terms_days).toBe(0);
  });
});
