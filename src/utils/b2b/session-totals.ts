import type { B2bSessionUnit } from '@/types/b2b';

const VAT_RATE = 0.15;

const round2 = (n: number): number =>
  Math.round((n + Number.EPSILON) * 100) / 100;

const toMoney = (n: number): string => round2(n).toFixed(2);

export type SessionTotalInput = {
  unit_price: string | number;
  price_includes_vat: boolean;
  discount_pct?: string | number | null;
  /** Defaults to 1 (per session). */
  quantity?: number;
  vat_rate?: string | number;
};

/**
 * Mirror of backend B2B line math for a single session (qty typically 1).
 * unit_excl = inclusive ? price / (1 + vat) : price
 * discount = unit_excl * qty * pct/100
 * taxable = unit_excl * qty − discount
 * vat = taxable * vat_rate
 * total = taxable + vat
 */
export function calculateSessionUnit(input: SessionTotalInput): B2bSessionUnit {
  const price = Number(input.unit_price);
  const pct = Number(input.discount_pct ?? 0);
  const qty = Number(input.quantity ?? 1);
  const rate =
    input.vat_rate != null && input.vat_rate !== ''
      ? Number(input.vat_rate) / (Number(input.vat_rate) > 1 ? 100 : 1)
      : VAT_RATE;

  if (!Number.isFinite(price) || price < 0) {
    return { excl_vat: '0.00', discount: '0.00', vat: '0.00', total: '0.00' };
  }

  const unitExcl = input.price_includes_vat
    ? round2(price / (1 + rate))
    : round2(price);
  const discount = round2(unitExcl * qty * (Number.isFinite(pct) ? pct : 0) / 100);
  const taxable = round2(unitExcl * qty - discount);
  const vat = round2(taxable * rate);
  const total = round2(taxable + vat);

  return {
    excl_vat: toMoney(unitExcl),
    discount: toMoney(discount),
    vat: toMoney(vat),
    total: toMoney(total),
  };
}

/** Sum session totals across N sessions with the same unit price. */
export function calculateSessionsGrandTotal(
  input: SessionTotalInput,
  sessionsCount: number
): B2bSessionUnit {
  const one = calculateSessionUnit({ ...input, quantity: 1 });
  const n = Math.max(0, Math.floor(sessionsCount));
  if (n <= 1) {
    return n === 1 ? one : { excl_vat: '0.00', discount: '0.00', vat: '0.00', total: '0.00' };
  }
  return calculateSessionUnit({ ...input, quantity: n });
}
