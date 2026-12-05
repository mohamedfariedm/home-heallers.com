import type {
  B2bInvoiceLine,
  B2bInvoiceTotals,
  B2bSessionRow,
} from '@/types/b2b';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';

const VAT_RATE = 0.15;

const round2 = (n: number): number =>
  Math.round((n + Number.EPSILON) * 100) / 100;

const toMoney = (n: number): string => round2(n).toFixed(2);

export type InvoiceLineBuildInput = {
  service_id: number;
  service_name: string;
  unit_price: number;
  discount_pct: number;
  price_includes_vat: boolean;
  quantity: number;
};

/**
 * Mirror of backend B2B invoice line math (plan §5.3 / contract Phase 2):
 * unit_price_excl_vat = inclusive ? price/1.15 : price (2 dp)
 * discount = unit * qty * pct / 100
 * taxable = unit * qty − discount
 * vat = taxable * 0.15
 */
export function buildInvoiceLine(input: InvoiceLineBuildInput): B2bInvoiceLine {
  const qty = Math.max(0, Math.floor(input.quantity));
  const price = Number.isFinite(input.unit_price) ? input.unit_price : 0;
  const pct = Number.isFinite(input.discount_pct) ? input.discount_pct : 0;

  const unitExcl = input.price_includes_vat
    ? round2(price / (1 + VAT_RATE))
    : round2(price);
  const discount = round2(unitExcl * qty * pct / 100);
  const taxable = round2(unitExcl * qty - discount);
  const vat = round2(taxable * VAT_RATE);
  const total = round2(taxable + vat);

  return {
    service: { id: input.service_id, name: input.service_name },
    quantity: qty,
    unit_price_excl_vat: toMoney(unitExcl),
    discount_amount: toMoney(discount),
    taxable_amount: toMoney(taxable),
    vat_rate: '15.00',
    vat_amount: toMoney(vat),
    total: toMoney(total),
  };
}

function lineGroupKey(session: B2bSessionRow): string {
  return [
    session.service?.id ?? 0,
    session.contract_unit_price ?? '0',
    session.contract_discount_pct ?? '0',
    session.contract_price_includes_vat ? '1' : '0',
  ].join('|');
}

/** Sum line money fields into invoice-level totals. */
export function sumInvoiceLines(lines: B2bInvoiceLine[]): B2bInvoiceTotals {
  let subtotal = 0;
  let discount = 0;
  let taxable = 0;
  let vat = 0;
  let total = 0;

  for (const line of lines) {
    const qty = Number(line.quantity) || 0;
    const unit = Number(line.unit_price_excl_vat) || 0;
    subtotal += unit * qty;
    discount += Number(line.discount_amount) || 0;
    taxable += Number(line.taxable_amount) || 0;
    vat += Number(line.vat_amount) || 0;
    total += Number(line.total) || 0;
  }

  return {
    subtotal_excl_vat: toMoney(subtotal),
    discount_total: toMoney(discount),
    taxable_amount: toMoney(taxable),
    vat_amount: toMoney(vat),
    total: toMoney(total),
  };
}

/**
 * Rebuild lines + totals from sessions after the admin excludes some.
 * Groups by service + contract price + discount % + inclusive flag.
 */
export function recomputePreviewFromSessions(
  sessions: B2bSessionRow[],
  excludedIds: Iterable<number> = []
): { lines: B2bInvoiceLine[]; totals: B2bInvoiceTotals; includedSessionIds: number[] } {
  const excluded = new Set(excludedIds);
  const included = sessions.filter((s) => !excluded.has(s.id));

  const groups = new Map<
    string,
    {
      service_id: number;
      service_name: string;
      unit_price: number;
      discount_pct: number;
      price_includes_vat: boolean;
      quantity: number;
    }
  >();

  for (const session of included) {
    const key = lineGroupKey(session);
    const existing = groups.get(key);
    if (existing) {
      existing.quantity += 1;
      continue;
    }
    groups.set(key, {
      service_id: session.service?.id ?? 0,
      service_name: resolveLocalizedName(session.service?.name) || 'Service',
      unit_price: Number(session.contract_unit_price) || 0,
      discount_pct: Number(session.contract_discount_pct) || 0,
      price_includes_vat: Boolean(session.contract_price_includes_vat),
      quantity: 1,
    });
  }

  const lines = Array.from(groups.values()).map(buildInvoiceLine);
  return {
    lines,
    totals: sumInvoiceLines(lines),
    includedSessionIds: included.map((s) => s.id),
  };
}
