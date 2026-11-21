import { describe, expect, it } from 'vitest';
import {
  calculateSessionUnit,
  calculateSessionsGrandTotal,
} from './session-totals';

describe('calculateSessionUnit', () => {
  it('computes excl-VAT price with discount and 15% VAT', () => {
    // 100 excl, 10% discount → taxable 90, vat 13.50, total 103.50
    expect(
      calculateSessionUnit({
        unit_price: '100.00',
        price_includes_vat: false,
        discount_pct: '10',
      })
    ).toEqual({
      excl_vat: '100.00',
      discount: '10.00',
      vat: '13.50',
      total: '103.50',
    });
  });

  it('strips VAT when price is inclusive', () => {
    // 115 incl → 100 excl, no discount → vat 15, total 115
    expect(
      calculateSessionUnit({
        unit_price: 115,
        price_includes_vat: true,
        discount_pct: 0,
      })
    ).toEqual({
      excl_vat: '100.00',
      discount: '0.00',
      vat: '15.00',
      total: '115.00',
    });
  });

  it('handles zero / invalid price safely', () => {
    expect(
      calculateSessionUnit({
        unit_price: 'abc',
        price_includes_vat: false,
      })
    ).toEqual({
      excl_vat: '0.00',
      discount: '0.00',
      vat: '0.00',
      total: '0.00',
    });
  });
});

describe('calculateSessionsGrandTotal', () => {
  it('scales by session count', () => {
    const one = calculateSessionUnit({
      unit_price: '100',
      price_includes_vat: false,
      discount_pct: 0,
    });
    const three = calculateSessionsGrandTotal(
      { unit_price: '100', price_includes_vat: false, discount_pct: 0 },
      3
    );
    expect(one.total).toBe('115.00');
    expect(three.excl_vat).toBe('100.00');
    expect(three.total).toBe('345.00');
  });

  it('returns zeros for zero sessions', () => {
    expect(
      calculateSessionsGrandTotal(
        { unit_price: '100', price_includes_vat: false },
        0
      )
    ).toEqual({
      excl_vat: '0.00',
      discount: '0.00',
      vat: '0.00',
      total: '0.00',
    });
  });
});
