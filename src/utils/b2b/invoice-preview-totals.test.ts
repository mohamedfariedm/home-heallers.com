import { describe, expect, it } from 'vitest';
import type { B2bSessionRow } from '@/types/b2b';
import {
  buildInvoiceLine,
  recomputePreviewFromSessions,
  sumInvoiceLines,
} from './invoice-preview-totals';

function session(
  overrides: Partial<B2bSessionRow> & { id: number }
): B2bSessionRow {
  return {
    reservation_id: 1,
    referral_id: 'HH-REF-CTR01-2026-0001',
    date: '2026-01-15',
    status: 'completed',
    center: { id: 1, name: 'Center', code: 'CTR01' },
    client: { id: 10, name: 'Patient A' },
    service: { id: 5, name: 'Physio' },
    doctor: null,
    verified_at: '2026-01-15T10:00:00Z',
    verified_by: { id: 1, name: 'Supervisor' },
    billing_status: 'unbilled',
    contract_unit_price: '100.00',
    contract_discount_pct: '0',
    contract_price_includes_vat: false,
    ...overrides,
  };
}

describe('buildInvoiceLine', () => {
  it('computes excl-VAT line with discount and 15% VAT', () => {
    // unit 100, qty 2, 10% disc → discount 20, taxable 180, vat 27, total 207
    expect(
      buildInvoiceLine({
        service_id: 1,
        service_name: 'Physio',
        unit_price: 100,
        discount_pct: 10,
        price_includes_vat: false,
        quantity: 2,
      })
    ).toMatchObject({
      quantity: 2,
      unit_price_excl_vat: '100.00',
      discount_amount: '20.00',
      taxable_amount: '180.00',
      vat_amount: '27.00',
      total: '207.00',
    });
  });

  it('strips VAT when price is inclusive', () => {
    // 115 incl → 100 excl, qty 1, no discount
    expect(
      buildInvoiceLine({
        service_id: 1,
        service_name: 'Physio',
        unit_price: 115,
        discount_pct: 0,
        price_includes_vat: true,
        quantity: 1,
      })
    ).toMatchObject({
      unit_price_excl_vat: '100.00',
      discount_amount: '0.00',
      taxable_amount: '100.00',
      vat_amount: '15.00',
      total: '115.00',
    });
  });
});

describe('recomputePreviewFromSessions', () => {
  it('groups identical contract prices into one line', () => {
    const sessions = [
      session({ id: 1 }),
      session({ id: 2 }),
      session({
        id: 3,
        service: { id: 9, name: 'Massage' },
        contract_unit_price: '200.00',
      }),
    ];
    const { lines, totals, includedSessionIds } =
      recomputePreviewFromSessions(sessions);

    expect(includedSessionIds).toEqual([1, 2, 3]);
    expect(lines).toHaveLength(2);
    const physio = lines.find((l) => l.service.id === 5)!;
    expect(physio.quantity).toBe(2);
    expect(physio.total).toBe('230.00');
    expect(totals.total).toBe('460.00'); // 230 + 230 (200+15%vat=230)
  });

  it('recomputes totals when sessions are excluded', () => {
    const sessions = [
      session({ id: 1 }),
      session({ id: 2 }),
      session({ id: 3, contract_unit_price: '100.00' }),
    ];
    const before = recomputePreviewFromSessions(sessions);
    expect(before.totals.total).toBe('345.00');

    const after = recomputePreviewFromSessions(sessions, [2, 3]);
    expect(after.includedSessionIds).toEqual([1]);
    expect(after.lines).toHaveLength(1);
    expect(after.totals).toEqual({
      subtotal_excl_vat: '100.00',
      discount_total: '0.00',
      taxable_amount: '100.00',
      vat_amount: '15.00',
      total: '115.00',
    });
  });

  it('keeps separate lines when discount or inclusive flag differs', () => {
    const sessions = [
      session({ id: 1, contract_discount_pct: '0' }),
      session({
        id: 2,
        contract_discount_pct: '10',
      }),
      session({
        id: 3,
        contract_unit_price: '115.00',
        contract_price_includes_vat: true,
      }),
    ];
    const { lines } = recomputePreviewFromSessions(sessions);
    expect(lines).toHaveLength(3);
  });

  it('returns zero totals when all sessions excluded', () => {
    const sessions = [session({ id: 1 }), session({ id: 2 })];
    const result = recomputePreviewFromSessions(sessions, [1, 2]);
    expect(result.lines).toEqual([]);
    expect(result.totals).toEqual({
      subtotal_excl_vat: '0.00',
      discount_total: '0.00',
      taxable_amount: '0.00',
      vat_amount: '0.00',
      total: '0.00',
    });
  });
});

describe('sumInvoiceLines', () => {
  it('aggregates line totals', () => {
    const a = buildInvoiceLine({
      service_id: 1,
      service_name: 'A',
      unit_price: 100,
      discount_pct: 0,
      price_includes_vat: false,
      quantity: 1,
    });
    const b = buildInvoiceLine({
      service_id: 2,
      service_name: 'B',
      unit_price: 100,
      discount_pct: 0,
      price_includes_vat: false,
      quantity: 2,
    });
    expect(sumInvoiceLines([a, b]).total).toBe('345.00');
  });
});
