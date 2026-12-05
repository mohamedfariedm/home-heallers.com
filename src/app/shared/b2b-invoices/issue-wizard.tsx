'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Checkbox } from '@/components/ui/checkbox';
import Spinner from '@/components/ui/spinner';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useCenters } from '@/framework/centers';
import {
  useIssueB2bInvoices,
  usePreviewB2bInvoices,
} from '@/framework/b2b';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { recomputePreviewFromSessions } from '@/utils/b2b/invoice-preview-totals';
import type {
  B2bInvoice,
  B2bPreviewGroup,
  InvoiceGrouping,
} from '@/types/b2b';

type WizardStep = 'criteria' | 'preview' | 'done';

function IssueWizardBody({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('b2b-invoices');
  const { data: centersData } = useCenters('b2b_ready=1&limit=500');
  const { mutate: preview, isPending: previewing } = usePreviewB2bInvoices();
  const { mutate: issue, isPending: issuing } = useIssueB2bInvoices();

  const centers = useMemo(() => {
    const list = centersData?.data ?? [];
    return Array.isArray(list) ? list : [];
  }, [centersData]);

  const [step, setStep] = useState<WizardStep>('criteria');
  const [centerId, setCenterId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [clientId, setClientId] = useState('');
  const [grouping, setGrouping] = useState<InvoiceGrouping>('consolidated');
  const [groups, setGroups] = useState<B2bPreviewGroup[]>([]);
  const [excludedByGroup, setExcludedByGroup] = useState<
    Record<number, number[]>
  >({});
  const [issued, setIssued] = useState<B2bInvoice[]>([]);

  const selectedCenter = useMemo((): any => {
    return centers.find((c: any) => String(c.id) === String(centerId)) ?? null;
  }, [centers, centerId]);

  useEffect(() => {
    const groupingDefault = selectedCenter?.invoice_grouping as
      | InvoiceGrouping
      | undefined;
    if (groupingDefault) {
      setGrouping(groupingDefault);
    }
  }, [selectedCenter]);

  const displayGroups = useMemo(() => {
    return groups.map((group, index) => {
      const excluded = excludedByGroup[index] ?? [];
      const recomputed = recomputePreviewFromSessions(group.sessions, excluded);
      return {
        ...group,
        lines: recomputed.lines,
        totals: recomputed.totals,
        includedSessionIds: recomputed.includedSessionIds,
        excluded,
      };
    });
  }, [groups, excludedByGroup]);

  const allIncludedIds = useMemo(
    () => displayGroups.flatMap((g) => g.includedSessionIds),
    [displayGroups]
  );

  const toggleSession = (groupIndex: number, sessionId: number) => {
    setExcludedByGroup((prev) => {
      const current = prev[groupIndex] ?? [];
      const next = current.includes(sessionId)
        ? current.filter((id) => id !== sessionId)
        : [...current, sessionId];
      return { ...prev, [groupIndex]: next };
    });
  };

  const runPreview = () => {
    if (!centerId || !from || !to) return;
    preview(
      {
        center_id: Number(centerId),
        from,
        to,
        grouping,
        ...(clientId ? { client_id: Number(clientId) } : {}),
      },
      {
        onSuccess: (data: any) => {
          const nextGroups: B2bPreviewGroup[] = Array.isArray(data?.groups)
            ? data.groups
            : [];
          if (data?.grouping) setGrouping(data.grouping);
          setGroups(nextGroups);
          setExcludedByGroup({});
          setStep('preview');
        },
      }
    );
  };

  const runIssue = () => {
    if (!centerId || allIncludedIds.length === 0) return;
    issue(
      {
        center_id: Number(centerId),
        session_ids: allIncludedIds,
        grouping,
        period_from: from,
        period_to: to,
      },
      {
        onSuccess: (data: any) => {
          const list = Array.isArray(data) ? data : data ? [data] : [];
          setIssued(list);
          setStep('done');
        },
      }
    );
  };

  return (
    <div className="max-h-[85vh] overflow-y-auto p-6">
      <Text className="mb-1 text-lg font-semibold">{t('wizard_title')}</Text>
      <Text className="mb-4 text-xs text-gray-500">
        {step === 'criteria'
          ? t('step_criteria')
          : step === 'preview'
            ? t('step_preview')
            : t('step_done')}
      </Text>

      {step === 'criteria' ? (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium">
              {t('center')}
            </label>
            <select
              value={centerId}
              onChange={(e) => setCenterId(e.target.value)}
              className="h-10 w-full rounded-lg border border-gray-200 px-2 text-sm"
            >
              <option value="">{t('select_center')}</option>
              {centers.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `${c.code} — ` : ''}
                  {resolveLocalizedName(c.name)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="date"
              label={t('period_from')}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <Input
              type="date"
              label={t('period_to')}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <Input
            label={t('optional_patient')}
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          />
          <div>
            <label className="mb-1 block text-sm font-medium">
              {t('grouping')}
            </label>
            <select
              value={grouping}
              onChange={(e) =>
                setGrouping(e.target.value as InvoiceGrouping)
              }
              className="h-10 w-full rounded-lg border border-gray-200 px-2 text-sm"
            >
              <option value="consolidated">
                {t('grouping_consolidated')}
              </option>
              <option value="per_patient">{t('grouping_per_patient')}</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>
              {t('cancel')}
            </Button>
            <Button
              disabled={!centerId || !from || !to || previewing}
              onClick={runPreview}
            >
              {previewing ? <Spinner size="sm" className="me-2" /> : null}
              {t('preview')}
            </Button>
          </div>
        </div>
      ) : null}

      {step === 'preview' ? (
        <div className="space-y-4">
          {displayGroups.length === 0 ? (
            <Text className="text-sm text-gray-500">{t('no_groups')}</Text>
          ) : (
            displayGroups.map((group, gi) => (
              <div
                key={gi}
                className="rounded-lg border border-gray-200 p-3"
              >
                <Text className="mb-2 text-sm font-semibold">
                  {t('beneficiary')}:{' '}
                  {group.beneficiary_client?.name || '—'}
                </Text>

                <Text className="mb-1 text-xs font-medium text-gray-500">
                  {t('sessions')}
                </Text>
                <div className="mb-3 max-h-48 overflow-y-auto rounded border border-gray-100">
                  <table className="min-w-full text-xs">
                    <tbody>
                      {group.sessions.map((s) => {
                        const excluded = group.excluded.includes(s.id);
                        return (
                          <tr
                            key={s.id}
                            className={
                              excluded
                                ? 'bg-gray-50 text-gray-400 line-through'
                                : ''
                            }
                          >
                            <td className="px-2 py-1">
                              <Checkbox
                                checked={!excluded}
                                onChange={() => toggleSession(gi, s.id)}
                              />
                            </td>
                            <td className="px-2 py-1 whitespace-nowrap">
                              {s.date}
                            </td>
                            <td className="px-2 py-1">
                              {s.client?.name}
                            </td>
                            <td className="px-2 py-1">
                              {resolveLocalizedName(s.service?.name)}
                            </td>
                            <td className="px-2 py-1">
                              {s.contract_unit_price}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <Text className="mb-1 text-xs font-medium text-gray-500">
                  {t('lines')}
                </Text>
                <table className="mb-3 min-w-full text-xs">
                  <thead>
                    <tr className="text-left text-gray-500">
                      <th className="px-2 py-1">Service</th>
                      <th className="px-2 py-1">Qty</th>
                      <th className="px-2 py-1">Unit</th>
                      <th className="px-2 py-1">Disc</th>
                      <th className="px-2 py-1">VAT</th>
                      <th className="px-2 py-1">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.lines.map((line, li) => (
                      <tr key={li} className="border-t border-gray-100">
                        <td className="px-2 py-1">
                          {resolveLocalizedName(line.service?.name)}
                        </td>
                        <td className="px-2 py-1">{line.quantity}</td>
                        <td className="px-2 py-1">
                          {line.unit_price_excl_vat}
                        </td>
                        <td className="px-2 py-1">
                          {line.discount_amount}
                        </td>
                        <td className="px-2 py-1">{line.vat_amount}</td>
                        <td className="px-2 py-1">{line.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <dl className="grid grid-cols-2 gap-1 text-xs sm:grid-cols-5">
                  <div>
                    <dt className="text-gray-500">{t('subtotal')}</dt>
                    <dd>{group.totals.subtotal_excl_vat}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">{t('discount')}</dt>
                    <dd>{group.totals.discount_total}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">{t('taxable')}</dt>
                    <dd>{group.totals.taxable_amount}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">{t('vat')}</dt>
                    <dd>{group.totals.vat_amount}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">{t('total')}</dt>
                    <dd className="font-semibold">{group.totals.total}</dd>
                  </div>
                </dl>
              </div>
            ))
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setStep('criteria')}>
              {t('back')}
            </Button>
            <Button
              disabled={allIncludedIds.length === 0 || issuing}
              onClick={runIssue}
            >
              {issuing ? <Spinner size="sm" className="me-2" /> : null}
              {t('confirm_issue')}
            </Button>
          </div>
        </div>
      ) : null}

      {step === 'done' ? (
        <div className="space-y-3">
          <Text className="text-sm font-medium">{t('issued_numbers')}</Text>
          <ul className="list-inside list-disc text-sm">
            {issued.map((inv) => (
              <li key={inv.id} className="font-mono">
                {inv.invoice_number}
              </li>
            ))}
          </ul>
          <div className="flex justify-end">
            <Button onClick={onClose}>{t('done')}</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function IssueInvoiceButton() {
  const { t } = useTranslation('b2b-invoices');
  const { openModal, closeModal } = useModal();

  return (
    <Button
      onClick={() =>
        openModal({
          customSize: '860px',
          view: <IssueWizardBody onClose={closeModal} />,
        })
      }
    >
      {t('issue_invoice')}
    </Button>
  );
}
