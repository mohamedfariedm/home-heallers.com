'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Text, Title } from '@/components/ui/text';
import Spinner from '@/components/ui/spinner';
import {
  downloadB2bInvoicePdf,
  downloadB2bInvoiceXml,
  useB2bInvoice,
  useRetryB2bInvoice,
} from '@/framework/b2b';
import { routes } from '@/config/routes';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { localeRangeArrow } from '@/utils/locale-range-arrow';
import type { B2bInvoice } from '@/types/b2b';
import { B2bDocumentChip, B2bZatcaChip } from './status-chip';
import { ZatcaMessagesButton } from './zatca-messages';
import CreditNoteButton from './credit-note-modal';
import DebitNoteButton from './debit-note-modal';
import SendWhatsAppButton from './send-whatsapp-modal';
import toast from 'react-hot-toast';

function unwrapInvoice(data: any): B2bInvoice | null {
  const raw = data?.data?.data ?? data?.data ?? data;
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  return raw as B2bInvoice;
}

export default function B2bInvoiceDetail({
  invoiceId,
}: {
  invoiceId: string;
}) {
  const { t } = useTranslation('b2b-invoices');
  const { data, isLoading, refetch } = useB2bInvoice(invoiceId);
  const { mutate: retry, isPending: retrying } = useRetryB2bInvoice();
  const [downloading, setDownloading] = useState<'pdf' | 'xml' | null>(null);

  if (isLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const invoice = unwrapInvoice(data);
  if (!invoice) {
    return <Text>{t('empty')}</Text>;
  }

  const cleared = invoice.zatca_status === 'CLEARED';
  const retryable = ['REJECTED', 'FAILED'].includes(
    String(invoice.zatca_status)
  );
  const lines = Array.isArray(invoice.lines) ? invoice.lines : [];
  const sessions = Array.isArray(invoice.sessions) ? invoice.sessions : [];
  const submissions = Array.isArray(invoice.submissions)
    ? invoice.submissions
    : [];

  const download = async (kind: 'pdf' | 'xml') => {
    setDownloading(kind);
    try {
      if (kind === 'pdf') {
        await downloadB2bInvoicePdf(
          invoice.id,
          `${invoice.invoice_number}.pdf`
        );
      } else {
        await downloadB2bInvoiceXml(
          invoice.id,
          `${invoice.invoice_number}.xml`
        );
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          `Failed to download ${kind.toUpperCase()}`
      );
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Title as="h2" className="text-xl">
              {invoice.invoice_number}
            </Title>
            <B2bDocumentChip type={invoice.document_type} />
            <B2bZatcaChip status={invoice.zatca_status} />
          </div>
          <div className="mt-2">
            <ZatcaMessagesButton
              errors={invoice.zatca_errors}
              warnings={invoice.zatca_warnings}
            />
          </div>
        </div>
        <Link href={routes.b2bInvoices.index}>
          <span className="text-sm text-blue-600 hover:underline">
            {typeof document !== 'undefined' &&
            (document.documentElement.lang === 'ar' ||
              window.location.pathname.startsWith('/ar'))
              ? '→'
              : '←'}{' '}
            {t('back_to_list')}
          </span>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <Button
          size="sm"
          variant="outline"
          disabled={downloading === 'pdf'}
          onClick={() => download('pdf')}
        >
          {t('download_pdf')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={downloading === 'xml'}
          onClick={() => download('xml')}
        >
          {t('download_xml')}
        </Button>
        {retryable ? (
          <Button
            size="sm"
            variant="outline"
            disabled={retrying}
            onClick={() =>
              retry(invoice.id, { onSuccess: () => refetch() })
            }
          >
            {t('retry')}
          </Button>
        ) : null}
        <CreditNoteButton invoice={invoice} disabled={!cleared} />
        <DebitNoteButton invoice={invoice} disabled={!cleared} />
        <SendWhatsAppButton invoice={invoice} disabled={!cleared} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <Text className="mb-3 font-semibold">{t('detail_title')}</Text>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">{t('center')}</dt>
              <dd>
                {invoice.center?.code ? `${invoice.center.code} · ` : ''}
                {resolveLocalizedName(invoice.center?.name)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">{t('beneficiary')}</dt>
              <dd>{invoice.beneficiary_client?.name || '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">{t('issue_date')}</dt>
              <dd>{invoice.issue_date}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">{t('due_date')}</dt>
              <dd>{invoice.due_date || '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">{t('col_period')}</dt>
              <dd>
                {invoice.period_from && invoice.period_to
                  ? `${invoice.period_from} ${localeRangeArrow()} ${invoice.period_to}`
                  : '—'}
              </dd>
            </div>
            {invoice.original_invoice ? (
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">{t('original_invoice')}</dt>
                <dd>
                  <Link
                    href={routes.b2bInvoices.detail(
                      invoice.original_invoice.id
                    )}
                    className="text-blue-600 hover:underline"
                  >
                    {invoice.original_invoice.invoice_number}
                  </Link>
                </dd>
              </div>
            ) : null}
            {invoice.whatsapp_sent_at ? (
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">{t('whatsapp_sent')}</dt>
                <dd className="text-end">
                  {invoice.whatsapp_sent_at}
                  {invoice.whatsapp_sent_to
                    ? ` ${localeRangeArrow()} ${invoice.whatsapp_sent_to}`
                    : ''}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <Text className="mb-3 font-semibold">{t('totals')}</Text>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">{t('subtotal')}</dt>
              <dd>{invoice.subtotal_excl_vat}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">{t('discount')}</dt>
              <dd>{invoice.discount_total}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">{t('taxable')}</dt>
              <dd>{invoice.taxable_amount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">{t('vat')}</dt>
              <dd>{invoice.vat_amount}</dd>
            </div>
            <div className="flex justify-between border-t pt-2">
              <dt className="text-gray-500">{t('total')}</dt>
              <dd className="font-semibold">{invoice.total}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">{t('amount_paid')}</dt>
              <dd>{invoice.amount_paid}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">{t('col_outstanding')}</dt>
              <dd>{invoice.outstanding}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-4 py-3 font-semibold">
          {t('lines')}
        </div>
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-3 py-2">Service</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Unit excl.</th>
              <th className="px-3 py-2">Discount</th>
              <th className="px-3 py-2">Taxable</th>
              <th className="px-3 py-2">VAT</th>
              <th className="px-3 py-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-6 text-center text-gray-500"
                >
                  —
                </td>
              </tr>
            ) : (
              lines.map((line, i) => (
                <tr key={line.id ?? i} className="border-t border-gray-100">
                  <td className="px-3 py-2">
                    {resolveLocalizedName(line.service?.name)}
                  </td>
                  <td className="px-3 py-2">{line.quantity}</td>
                  <td className="px-3 py-2">{line.unit_price_excl_vat}</td>
                  <td className="px-3 py-2">{line.discount_amount}</td>
                  <td className="px-3 py-2">{line.taxable_amount}</td>
                  <td className="px-3 py-2">{line.vat_amount}</td>
                  <td className="px-3 py-2">{line.total}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-4 py-3 font-semibold">
          {t('linked_sessions')}
        </div>
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Patient</th>
              <th className="px-3 py-2">Service</th>
              <th className="px-3 py-2">Referral</th>
              <th className="px-3 py-2">Price</th>
            </tr>
          </thead>
          <tbody>
            {sessions.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-6 text-center text-gray-500"
                >
                  —
                </td>
              </tr>
            ) : (
              sessions.map((s) => (
                <tr key={s.id} className="border-t border-gray-100">
                  <td className="px-3 py-2">{s.id}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{s.date}</td>
                  <td className="px-3 py-2">{s.client?.name}</td>
                  <td className="px-3 py-2">
                    {resolveLocalizedName(s.service?.name)}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {s.referral_id || '—'}
                  </td>
                  <td className="px-3 py-2">{s.contract_unit_price}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <Text className="mb-3 font-semibold">{t('submission_history')}</Text>
        {submissions.length === 0 ? (
          <Text className="text-sm text-gray-500">{t('no_submissions')}</Text>
        ) : (
          <ul className="space-y-3">
            {submissions.map((sub) => (
              <li
                key={sub.id}
                className="rounded border border-gray-100 p-3 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <B2bZatcaChip status={sub.status} />
                  <span className="text-xs text-gray-500">
                    {sub.created_at}
                  </span>
                </div>
                <div className="mt-2">
                  <ZatcaMessagesButton
                    errors={sub.errors}
                    warnings={sub.warnings}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
