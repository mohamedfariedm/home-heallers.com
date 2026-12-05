'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import Spinner from '@/components/ui/spinner';
import { usePermissions } from '@/context/PermissionsContext';
import {
  downloadCenterStatementPdf,
  useCenterAccountSummary,
  useCenterStatement,
} from '@/framework/centers';
import { formatLocalYmd } from '@/utils/default-date-range';
import {
  buildStatementCsv,
  downloadCsvFile,
  type StatementCsvColumn,
  type StatementCsvRow,
} from '@/utils/b2b/statement-csv';
import type {
  CenterAccountSummary,
  CenterStatement,
  CenterStatementEntry,
} from '@/types/b2b';
import CenterAccountAging from './center-account-aging';
import CenterReceipts from './center-receipts';
import SendStatementButton from './send-statement-modal';

type Props = {
  centerId: number;
  centerName?: string;
};

type StatementRow = {
  kind: 'opening' | 'entry' | 'closing';
  date: string;
  reference: string;
  type: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
};

const ENTRY_TYPE_LABELS: Record<string, string> = {
  invoice: 'entry_type_invoice',
  credit_note: 'entry_type_credit_note',
  debit_note: 'entry_type_debit_note',
  receipt: 'entry_type_receipt',
  opening_balance: 'entry_type_opening_balance',
};

function pickStatement(payload: any): CenterStatement | null {
  if (!payload || typeof payload !== 'object') return null;
  const candidate = payload?.data?.data ?? payload?.data ?? payload;
  if (!candidate || typeof candidate !== 'object') return null;
  if (!('entries' in candidate) && !('opening_balance' in candidate)) return null;
  return candidate as CenterStatement;
}

function pickSummary(payload: any): CenterAccountSummary | null {
  if (!payload || typeof payload !== 'object') return null;
  const candidate = payload?.data?.data ?? payload?.data ?? payload;
  if (!candidate || typeof candidate !== 'object') return null;
  if (!('invoiced_ytd' in candidate) && !('aging' in candidate)) return null;
  return candidate as CenterAccountSummary;
}

function money(value: string | number | null | undefined): string {
  const parsed = Number(value ?? 0);
  return (Number.isFinite(parsed) ? parsed : 0).toFixed(2);
}

function startOfYear(now: Date = new Date()): string {
  return formatLocalYmd(new Date(now.getFullYear(), 0, 1));
}

function daysAgo(now: Date, days: number): string {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  return formatLocalYmd(date);
}

export default function CenterAccount({ centerId, centerName }: Props) {
  const { t } = useTranslation('center-account');
  const { permissions } = usePermissions();
  const canViewStatement = !!permissions?.includes('b2b.statements.view');
  const canRecordPayments = !!permissions?.includes('b2b.payments.record');

  const [from, setFrom] = useState(startOfYear());
  const [to, setTo] = useState(formatLocalYmd(new Date()));
  const [applied, setApplied] = useState({
    from: startOfYear(),
    to: formatLocalYmd(new Date()),
  });
  const [downloading, setDownloading] = useState(false);

  const param = useMemo(() => {
    const params = new URLSearchParams();
    if (applied.from) params.set('from', applied.from);
    if (applied.to) params.set('to', applied.to);
    return params.toString();
  }, [applied]);

  const {
    data: statementData,
    isLoading: statementLoading,
    error: statementError,
  } = useCenterStatement(canViewStatement ? centerId : null, param);

  const { data: summaryData, isLoading: summaryLoading } =
    useCenterAccountSummary(canViewStatement ? centerId : null);

  const statement = useMemo(
    () => pickStatement(statementData),
    [statementData]
  );
  const summary = useMemo(
    () => pickSummary(summaryData),
    [summaryData]
  );

  const rows = useMemo<StatementRow[]>(() => {
    if (!statement) return [];

    const opening: StatementRow = {
      kind: 'opening',
      date: statement.from ?? applied.from ?? '',
      reference: '',
      type: 'opening_balance',
      description: t('row_opening_balance'),
      debit: '',
      credit: '',
      balance: money(statement.opening_balance),
    };

    const entries: StatementRow[] = (statement.entries ?? []).map(
      (entry: CenterStatementEntry) => ({
        kind: 'entry',
        date: entry.entry_date ?? '',
        reference: entry.reference ?? '',
        type: entry.type ?? '',
        description: entry.description ?? '',
        debit: money(entry.debit),
        credit: money(entry.credit),
        balance: money(entry.balance),
      })
    );

    const closing: StatementRow = {
      kind: 'closing',
      date: statement.to ?? applied.to ?? '',
      reference: '',
      type: 'closing_balance',
      description: t('row_closing_balance'),
      debit: '',
      credit: '',
      balance: money(statement.closing_balance),
    };

    return [opening, ...entries, closing];
  }, [statement, applied, t]);

  const csvRows = useMemo<StatementCsvRow[]>(
    () =>
      rows.map((row) => ({
        date: row.date,
        reference: row.reference,
        type: row.type,
        description: row.description,
        debit: row.debit,
        credit: row.credit,
        balance: row.balance,
      })),
    [rows]
  );

  const csvColumns = useMemo<StatementCsvColumn[]>(
    () => [
      { key: 'date', label: t('col_date') },
      { key: 'reference', label: t('col_reference') },
      { key: 'type', label: t('col_type') },
      { key: 'description', label: t('col_description') },
      { key: 'debit', label: t('col_debit') },
      { key: 'credit', label: t('col_credit') },
      { key: 'balance', label: t('col_balance') },
    ],
    [t]
  );

  const handleExport = () => {
    if (!csvRows.length) return;
    const fileName = `center-${centerId}-statement-${applied.from || 'all'}-${applied.to || 'all'}`;
    downloadCsvFile(buildStatementCsv(csvRows, csvColumns), fileName);
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadCenterStatementPdf(
        centerId,
        param,
        `center-${centerId}-statement-${applied.from || 'all'}-${applied.to || 'all'}.pdf`
      );
    } catch {
      // The framework layer already surfaces the toast.
    } finally {
      setDownloading(false);
    }
  };

  const applyPreset = (preset: 'ytd' | 'last30' | 'last90' | 'all') => {
    const now = new Date();
    let nextFrom = '';
    let nextTo = formatLocalYmd(now);

    if (preset === 'ytd') nextFrom = startOfYear(now);
    if (preset === 'last30') nextFrom = daysAgo(now, 29);
    if (preset === 'last90') nextFrom = daysAgo(now, 89);
    if (preset === 'all') nextFrom = '';

    setFrom(nextFrom);
    setTo(nextTo);
    setApplied({ from: nextFrom, to: nextTo });
  };

  const kpis = useMemo(
    () => [
      {
        label: t('kpi_invoiced_ytd'),
        value: money(summary?.invoiced_ytd),
      },
      { label: t('kpi_paid_ytd'), value: money(summary?.paid_ytd) },
      { label: t('kpi_outstanding'), value: money(summary?.outstanding) },
      {
        label: t('kpi_on_account_credit'),
        value: money(summary?.on_account_credit),
      },
      {
        label: t('kpi_unbilled_sessions'),
        value: money(summary?.unbilled_sessions?.value),
        hint: t('sessions_count', {
          count: summary?.unbilled_sessions?.count ?? 0,
        }),
      },
      {
        label: t('kpi_unverified_completed'),
        value: String(summary?.unverified_completed_count ?? 0),
      },
    ],
    [summary, t]
  );

  if (!canViewStatement && !canRecordPayments) {
    return (
      <div className="px-6 py-6">
        <div className="rounded-md border border-gray-200 bg-white p-6 text-sm text-gray-600">
          {t('no_permission_statement')}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 px-6 pb-4">
      {canViewStatement ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-gray-200 bg-white p-3"
              >
                <Text className="text-xs text-gray-500">{kpi.label}</Text>
                <Text className="mt-1 text-lg font-semibold text-gray-900">
                  {summaryLoading ? '—' : kpi.value}
                </Text>
                {kpi.hint ? (
                  <Text className="text-xs text-gray-500">{kpi.hint}</Text>
                ) : null}
              </div>
            ))}
          </div>

          <CenterAccountAging aging={summary?.aging} />

          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap items-end gap-3">
              <Input
                type="date"
                label={t('period_from')}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full md:w-48"
              />
              <Input
                type="date"
                label={t('period_to')}
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-full md:w-48"
              />
              <Button
                type="button"
                onClick={() => setApplied({ from, to })}
                disabled={statementLoading}
              >
                {t('apply')}
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset('ytd')}
                >
                  {t('preset_ytd')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset('last30')}
                >
                  {t('preset_30')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset('last90')}
                >
                  {t('preset_90')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset('all')}
                >
                  {t('preset_all')}
                </Button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!csvRows.length}
                onClick={handleExport}
              >
                {t('export_csv')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={downloading}
                disabled={downloading}
                onClick={handleDownloadPdf}
              >
                {t('download_pdf')}
              </Button>
              <SendStatementButton
                centerId={centerId}
                centerName={centerName}
                from={applied.from}
                to={applied.to}
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            {statementLoading ? (
              <div className="flex justify-center py-10">
                <Spinner size="lg" />
              </div>
            ) : statementError ? (
              <div className="px-3 py-6 text-center text-sm text-red-600">
                {(statementError as any)?.response?.data?.message ||
                  (statementError as any)?.message ||
                  t('statement_failed')}
              </div>
            ) : (
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left">
                  <tr>
                    <th className="px-3 py-2">{t('col_date')}</th>
                    <th className="px-3 py-2">{t('col_reference')}</th>
                    <th className="px-3 py-2">{t('col_type')}</th>
                    <th className="px-3 py-2">{t('col_description')}</th>
                    <th className="px-3 py-2 text-end">{t('col_debit')}</th>
                    <th className="px-3 py-2 text-end">{t('col_credit')}</th>
                    <th className="px-3 py-2 text-end">{t('col_balance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length <= 2 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-6 text-center text-gray-500"
                      >
                        {t('empty_statement')}
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, index) => (
                      <tr
                        key={`${row.kind}-${row.reference}-${index}`}
                        className={
                          row.kind === 'entry'
                            ? 'border-t border-gray-100'
                            : 'bg-gray-50 font-medium'
                        }
                      >
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.date || '—'}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">
                          {row.reference || '—'}
                        </td>
                        <td className="px-3 py-2">
                          {row.type
                            ? t(
                                ENTRY_TYPE_LABELS[row.type] ?? 'entry_type_other',
                                row.type
                              )
                            : '—'}
                        </td>
                        <td className="px-3 py-2">{row.description || '—'}</td>
                        <td className="px-3 py-2 text-end">
                          {row.debit || '—'}
                        </td>
                        <td className="px-3 py-2 text-end">
                          {row.credit || '—'}
                        </td>
                        <td className="px-3 py-2 text-end">{row.balance}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-md border border-gray-200 bg-white p-6 text-sm text-gray-600">
          {t('no_permission_statement')}
        </div>
      )}

      {canRecordPayments ? <CenterReceipts centerId={centerId} /> : null}
    </div>
  );
}
