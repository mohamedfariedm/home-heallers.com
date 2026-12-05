import { describe, expect, it } from 'vitest';
import {
  autoAllocateReceipt,
  normalizeAllocationLines,
  sortInvoicesByDueDate,
  toMoneyNumber,
  validateReceiptAllocations,
  type AllocatableInvoice,
} from './receipt-allocation';

const invoices: AllocatableInvoice[] = [
  {
    id: 3,
    invoice_number: 'B-INV-2026-000003',
    issue_date: '2026-02-01',
    due_date: '2026-03-03',
    outstanding: '300.00',
  },
  {
    id: 1,
    invoice_number: 'B-INV-2026-000001',
    issue_date: '2026-01-01',
    due_date: '2026-01-31',
    outstanding: '500.00',
  },
  {
    id: 2,
    invoice_number: 'B-INV-2026-000002',
    issue_date: '2026-01-15',
    due_date: '2026-02-14',
    outstanding: '200.00',
  },
];

describe('toMoneyNumber', () => {
  it('parses strings, numbers and junk values', () => {
    expect(toMoneyNumber('1234.567')).toBe(1234.57);
    expect(toMoneyNumber(10)).toBe(10);
    expect(toMoneyNumber('')).toBe(0);
    expect(toMoneyNumber(null)).toBe(0);
    expect(toMoneyNumber('abc')).toBe(0);
  });
});

describe('sortInvoicesByDueDate', () => {
  it('orders by due date ascending and puts dateless invoices last', () => {
    const sorted = sortInvoicesByDueDate([
      ...invoices,
      { id: 4, outstanding: '10.00', due_date: null, issue_date: null },
    ]);
    expect(sorted.map((i) => i.id)).toEqual([1, 2, 3, 4]);
  });

  it('does not mutate the input array', () => {
    const input = [...invoices];
    sortInvoicesByDueDate(input);
    expect(input.map((i) => i.id)).toEqual([3, 1, 2]);
  });
});

describe('autoAllocateReceipt', () => {
  it('allocates oldest due first and keeps the remainder as on-account credit', () => {
    const plan = autoAllocateReceipt('600.00', invoices);

    expect(plan.allocations).toEqual([
      { invoice_id: 1, amount: 500 },
      { invoice_id: 2, amount: 100 },
    ]);
    expect(plan.allocated_total).toBe(600);
    expect(plan.on_account_credit).toBe(0);
  });

  it('never allocates more than the receipt amount', () => {
    const plan = autoAllocateReceipt('250.00', invoices);

    expect(plan.allocated_total).toBe(250);
    expect(plan.on_account_credit).toBe(0);
    expect(plan.allocations).toEqual([{ invoice_id: 1, amount: 250 }]);
  });

  it('never allocates more than the invoice outstanding', () => {
    const plan = autoAllocateReceipt('1000.00', invoices);

    expect(plan.allocated_total).toBe(1000);
    expect(plan.on_account_credit).toBe(0);
    expect(
      plan.allocations.reduce((sum, line) => sum + line.amount, 0)
    ).toBeLessThanOrEqual(1000);
    expect(plan.allocations.map((l) => l.invoice_id)).toEqual([1, 2, 3]);
  });

  it('reports the leftover as on-account credit when the receipt exceeds the debt', () => {
    const plan = autoAllocateReceipt('1500.00', invoices);

    expect(plan.allocated_total).toBe(1000);
    expect(plan.on_account_credit).toBe(500);
  });

  it('skips invoices without outstanding balance', () => {
    const plan = autoAllocateReceipt('100.00', [
      { id: 9, outstanding: '0.00', due_date: '2026-01-01' },
      { id: 8, outstanding: '250.00', due_date: '2026-02-01' },
    ]);

    expect(plan.allocations).toEqual([{ invoice_id: 8, amount: 100 }]);
  });

  it('returns an empty plan for a zero or negative amount', () => {
    expect(autoAllocateReceipt('0', invoices).allocations).toEqual([]);
    expect(autoAllocateReceipt('-50', invoices).on_account_credit).toBe(0);
  });

  it('handles a receipt smaller than a single cent', () => {
    const plan = autoAllocateReceipt('0.001', invoices);
    expect(plan.allocations).toEqual([]);
    expect(plan.on_account_credit).toBe(0);
  });
});

describe('validateReceiptAllocations', () => {
  it('accepts a valid allocation set', () => {
    const result = validateReceiptAllocations({
      amount: '600.00',
      allocations: [
        { invoice_id: 1, amount: 500 },
        { invoice_id: 2, amount: 100 },
      ],
      invoices,
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.allocated_total).toBe(600);
    expect(result.on_account_credit).toBe(0);
  });

  it('flags an allocation that exceeds the receipt amount', () => {
    const result = validateReceiptAllocations({
      amount: '100.00',
      allocations: [{ invoice_id: 1, amount: 500 }],
      invoices,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain(
      'allocation_exceeds_receipt'
    );
  });

  it('flags an allocation that exceeds the invoice outstanding', () => {
    const result = validateReceiptAllocations({
      amount: '800.00',
      allocations: [{ invoice_id: 2, amount: 400 }],
      invoices,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain(
      'allocation_exceeds_outstanding'
    );
  });

  it('flags an invoice that is not open for the center', () => {
    const result = validateReceiptAllocations({
      amount: '100.00',
      allocations: [{ invoice_id: 999, amount: 50 }],
      invoices,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain(
      'allocation_unknown_invoice'
    );
  });

  it('flags a negative amount', () => {
    const result = validateReceiptAllocations({
      amount: '100.00',
      allocations: [{ invoice_id: 1, amount: -10 }],
      invoices,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain(
      'allocation_invalid_amount'
    );
  });

  it('keeps a partial allocation valid and reports the remainder', () => {
    const result = validateReceiptAllocations({
      amount: '800.00',
      allocations: [{ invoice_id: 1, amount: 500 }],
      invoices,
    });

    expect(result.valid).toBe(true);
    expect(result.allocated_total).toBe(500);
    expect(result.on_account_credit).toBe(300);
  });
});

describe('normalizeAllocationLines', () => {
  it('drops empty rows and rounds amounts', () => {
    expect(
      normalizeAllocationLines([
        { invoice_id: 1, amount: 100.456 },
        { invoice_id: 2, amount: 0 },
        { invoice_id: 0, amount: 50 },
      ])
    ).toEqual([{ invoice_id: 1, amount: 100.46 }]);
  });
});
