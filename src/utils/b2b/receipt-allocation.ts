/**
 * Pure helpers for receipt → invoice allocation (B2B phase 3).
 *
 * Rules enforced by the backend (see B2B_API_CONTRACT.md "Phase 3"):
 *  - sum of allocations ≤ receipt amount
 *  - per invoice allocation ≤ that invoice outstanding
 *  - the unallocated remainder stays as on-account credit
 */

export type AllocatableInvoice = {
  id: number;
  invoice_number?: string | null;
  issue_date?: string | null;
  due_date?: string | null;
  outstanding: string | number;
};

export type AllocationLine = {
  invoice_id: number;
  amount: number;
};

export type AllocationErrorCode =
  | 'allocation_exceeds_receipt'
  | 'allocation_exceeds_outstanding'
  | 'allocation_unknown_invoice'
  | 'allocation_invalid_amount';

export type AllocationError = {
  code: AllocationErrorCode;
  invoice_id?: number;
  message: string;
};

export type AllocationPlan = {
  allocations: AllocationLine[];
  allocated_total: number;
  on_account_credit: number;
};

export type AllocationValidation = AllocationPlan & {
  valid: boolean;
  errors: AllocationError[];
};

/** Half a cent — the tolerance used when comparing 2dp money amounts. */
export const MONEY_EPSILON = 0.005;

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Parse a money-ish value coming from the API into a safe 2dp number. */
export function toMoneyNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''));
  if (!Number.isFinite(parsed)) return 0;
  return roundMoney(parsed);
}

function dateSortValue(value: string | null | undefined): number {
  if (!value) return Number.POSITIVE_INFINITY;
  const time = Date.parse(value);
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

/** Oldest due date first; invoices without a due date go last. */
export function sortInvoicesByDueDate<T extends AllocatableInvoice>(
  invoices: T[]
): T[] {
  return [...invoices].sort((a, b) => {
    const dueDiff = dateSortValue(a.due_date) - dateSortValue(b.due_date);
    if (dueDiff !== 0) return dueDiff;

    const issueDiff = dateSortValue(a.issue_date) - dateSortValue(b.issue_date);
    if (issueDiff !== 0) return issueDiff;

    return Number(a.id) - Number(b.id);
  });
}

/**
 * Spread a receipt amount over the open invoices, oldest due date first.
 * Never allocates more than the receipt amount nor more than an invoice's
 * outstanding balance; whatever is left over becomes on-account credit.
 */
export function autoAllocateReceipt(
  amount: string | number,
  invoices: AllocatableInvoice[]
): AllocationPlan {
  let remaining = toMoneyNumber(amount);
  const allocations: AllocationLine[] = [];

  if (remaining <= 0) {
    return { allocations, allocated_total: 0, on_account_credit: 0 };
  }

  for (const invoice of sortInvoicesByDueDate(invoices ?? [])) {
    if (remaining <= MONEY_EPSILON) break;

    const outstanding = toMoneyNumber(invoice.outstanding);
    if (outstanding <= MONEY_EPSILON) continue;

    const applied = roundMoney(Math.min(remaining, outstanding));
    if (applied <= 0) continue;

    allocations.push({ invoice_id: invoice.id, amount: applied });
    remaining = roundMoney(remaining - applied);
  }

  const allocatedTotal = roundMoney(
    allocations.reduce((sum, line) => sum + line.amount, 0)
  );

  return {
    allocations,
    allocated_total: allocatedTotal,
    on_account_credit: roundMoney(
      toMoneyNumber(amount) - allocatedTotal
    ),
  };
}

export type ValidateReceiptAllocationsInput = {
  /** Receipt amount (or the unallocated amount for an existing receipt). */
  amount: string | number;
  allocations: AllocationLine[];
  invoices: AllocatableInvoice[];
};

/**
 * Validate a (possibly hand-edited) allocation set against the receipt amount
 * and the current outstanding of every invoice.
 */
export function validateReceiptAllocations({
  amount,
  allocations,
  invoices,
}: ValidateReceiptAllocationsInput): AllocationValidation {
  const errors: AllocationError[] = [];
  const receiptAmount = toMoneyNumber(amount);
  const lines = (allocations ?? []).filter(
    (line) => line && Number.isFinite(Number(line.invoice_id))
  );

  const invoiceMap = new Map<number, AllocatableInvoice>();
  for (const invoice of invoices ?? []) {
    invoiceMap.set(Number(invoice.id), invoice);
  }

  let allocatedTotal = 0;

  for (const line of lines) {
    const lineAmount = toMoneyNumber(line.amount);

    if (lineAmount < 0) {
      errors.push({
        code: 'allocation_invalid_amount',
        invoice_id: line.invoice_id,
        message: 'Allocation amount cannot be negative',
      });
      continue;
    }

    const invoice = invoiceMap.get(Number(line.invoice_id));
    if (!invoice) {
      errors.push({
        code: 'allocation_unknown_invoice',
        invoice_id: line.invoice_id,
        message: 'Invoice is not open for this center',
      });
      continue;
    }

    const outstanding = toMoneyNumber(invoice.outstanding);
    if (lineAmount - outstanding > MONEY_EPSILON) {
      errors.push({
        code: 'allocation_exceeds_outstanding',
        invoice_id: line.invoice_id,
        message: 'Allocation exceeds the invoice outstanding',
      });
      continue;
    }

    allocatedTotal = roundMoney(allocatedTotal + lineAmount);
  }

  if (allocatedTotal - receiptAmount > MONEY_EPSILON) {
    errors.push({
      code: 'allocation_exceeds_receipt',
      message: 'Allocated amount exceeds the receipt amount',
    });
  }

  const valid = errors.length === 0;

  return {
    valid,
    errors,
    allocations: lines.map((line) => ({
      invoice_id: line.invoice_id,
      amount: toMoneyNumber(line.amount),
    })),
    allocated_total: allocatedTotal,
    on_account_credit: roundMoney(receiptAmount - allocatedTotal),
  };
}

/** Drop empty rows and round the amounts before sending them to the API. */
export function normalizeAllocationLines(
  allocations: AllocationLine[]
): { invoice_id: number; amount: number }[] {
  return (allocations ?? [])
    .map((line) => ({
      invoice_id: Number(line.invoice_id),
      amount: toMoneyNumber(line.amount),
    }))
    .filter((line) => line.invoice_id > 0 && line.amount > 0);
}
