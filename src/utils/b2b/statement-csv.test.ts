import { describe, expect, it } from 'vitest';
import {
  buildStatementCsv,
  escapeCsvValue,
  type StatementCsvColumn,
  type StatementCsvRow,
} from './statement-csv';

const columns: StatementCsvColumn[] = [
  { key: 'date', label: 'Date' },
  { key: 'reference', label: 'Reference' },
  { key: 'type', label: 'Type' },
  { key: 'description', label: 'Description' },
  { key: 'debit', label: 'Debit' },
  { key: 'credit', label: 'Credit' },
  { key: 'balance', label: 'Balance' },
];

const rows: StatementCsvRow[] = [
  {
    date: '2026-01-31',
    reference: 'B-INV-2026-000001',
    type: 'invoice',
    description: 'Invoice B-INV-2026-000001',
    debit: '500.00',
    credit: '0.00',
    balance: '500.00',
  },
  {
    date: '2026-02-02',
    reference: 'B-RCP-2026-000001',
    type: 'receipt',
    description: 'Bank transfer, ref 123',
    debit: '0.00',
    credit: '200.00',
    balance: '300.00',
  },
];

describe('escapeCsvValue', () => {
  it('keeps plain values untouched', () => {
    expect(escapeCsvValue('B-INV-1')).toBe('B-INV-1');
    expect(escapeCsvValue(12)).toBe('12');
  });

  it('quotes values with separators, quotes or line breaks', () => {
    expect(escapeCsvValue('a,b')).toBe('"a,b"');
    expect(escapeCsvValue('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvValue('line1\nline2')).toBe('"line1\nline2"');
  });

  it('renders null and undefined as empty cells', () => {
    expect(escapeCsvValue(null)).toBe('');
    expect(escapeCsvValue(undefined)).toBe('');
  });
});

describe('buildStatementCsv', () => {
  it('writes the header row and one line per statement entry', () => {
    const csv = buildStatementCsv(rows, columns);
    const lines = csv.split('\n');

    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(
      'Date,Reference,Type,Description,Debit,Credit,Balance'
    );
    expect(lines[1]).toBe(
      '2026-01-31,B-INV-2026-000001,invoice,Invoice B-INV-2026-000001,500.00,0.00,500.00'
    );
  });

  it('escapes commas inside descriptions', () => {
    const csv = buildStatementCsv(
      [{ ...rows[0], description: 'Sessions, 3 patients' }],
      columns
    );
    expect(csv).toContain('"Sessions, 3 patients"');
  });

  it('returns only the header when there are no rows', () => {
    expect(buildStatementCsv([], columns)).toBe(
      'Date,Reference,Type,Description,Debit,Credit,Balance'
    );
  });
});
