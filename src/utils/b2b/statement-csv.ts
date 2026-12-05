/**
 * Client-side CSV export for the center statement (B2B phase 3).
 * The backend statement endpoint has no export variant, so the rows are
 * serialised from the statement payload that is already loaded.
 */

export type StatementCsvRow = {
  date: string;
  reference: string;
  type: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
};

export type StatementCsvColumn = {
  key: keyof StatementCsvRow;
  label: string;
};

/** Quote a value when it contains a separator, a quote or a line break. */
export function escapeCsvValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildStatementCsv(
  rows: StatementCsvRow[],
  columns: StatementCsvColumn[]
): string {
  const header = columns.map((column) => escapeCsvValue(column.label)).join(',');
  const body = (rows ?? []).map((row) =>
    columns.map((column) => escapeCsvValue(row[column.key])).join(',')
  );
  return [header, ...body].join('\n');
}

/** Trigger a browser download for the given CSV content. */
export function downloadCsvFile(content: string, fileName: string): void {
  if (typeof document === 'undefined') return;
  // BOM keeps Excel happy with UTF-8 (Arabic center names / descriptions).
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
