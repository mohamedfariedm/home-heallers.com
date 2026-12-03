'use client';

import React, { useMemo, useState } from 'react';
import { useSetAtom } from 'jotai';
import { useTranslation } from 'react-i18next';
import {
  PiArrowLeftBold,
  PiBellSimpleRingingFill,
  PiCheckBold,
  PiClockCountdownBold,
  PiInfoBold,
  PiPencilSimpleLineBold,
  PiTicketBold,
  PiToggleLeftBold,
  PiWarningBold,
  PiWarningCircleFill,
  PiXBold,
  PiSortAscendingBold,
} from 'react-icons/pi';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { DatePicker } from '@/components/ui/datepicker';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ActionIcon } from '@/components/ui/action-icon';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useBulkUpdateGeoRegions } from '@/framework/geo-regions';
import type {
  GeoBilingual,
  GeoLang,
  GeoRegionBulkFailure,
  GeoRegionBulkPayload,
  GeoRegionBulkResult,
  GeoRegionListFilters,
} from '@/types/geo-regions';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import cn from '@/utils/class-names';
import CouponSelect from './coupon-select';
import { geoBulkJobAtom } from './bulk-job';
import type { RegionSelectionState } from './use-region-selection';
import {
  EMPTY_BULK_FORM,
  MAX_BODY,
  MAX_PRIORITY,
  MAX_TITLE,
  buildBulkFields,
  enabledSections,
  mapServerBulkErrors,
  validateBulkForm,
  type BulkErrorCode,
  type BulkFormValues,
} from './bulk-validation';

type Stage = 'form' | 'confirm' | 'running' | 'result' | 'error';

const LANGS: { key: GeoLang; label: string }[] = [
  { key: 'ar', label: 'العربية' },
  { key: 'en', label: 'English' },
];

const labelCls = 'mb-1.5 block text-sm font-medium text-gray-700';

export interface BulkEditModalProps {
  selection: RegionSelectionState;
  /** How many regions the job will touch (already net of exclusions). */
  count: number;
  filters: GeoRegionListFilters;
  /** id → display name for the regions the page already knows about. */
  names: Record<number, string>;
  onCompleted: (result: GeoRegionBulkResult) => void;
}

function CharCounter({ value, max }: { value: string; max: number }) {
  return (
    <span
      className={cn(
        'text-xs tabular-nums',
        value.length > max ? 'text-red-500' : 'text-gray-400'
      )}
    >
      {value.length}/{max}
    </span>
  );
}

function SectionCard({
  icon: Icon,
  title,
  description,
  enabled,
  onToggle,
  disabled,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border bg-white transition-colors',
        enabled
          ? 'border-[#143087]/40 shadow-sm ring-1 ring-[#143087]/10'
          : 'border-gray-200'
      )}
    >
      <div className="flex items-center gap-3 px-4 py-3.5">
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
            enabled ? 'bg-[#143087] text-white' : 'bg-gray-100 text-gray-500'
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-xs text-gray-500">{description}</p>
        </div>
        <Switch
          checked={enabled}
          onChange={onToggle}
          disabled={disabled}
          aria-label={title}
        />
      </div>
      {enabled && (
        <div className="space-y-4 border-t border-gray-100 px-4 pb-4 pt-4">
          {children}
        </div>
      )}
    </div>
  );
}

function PulseIcon({
  icon: Icon,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: 'blue' | 'green' | 'amber';
}) {
  const bg =
    tone === 'green'
      ? 'bg-green-500'
      : tone === 'amber'
        ? 'bg-amber-500'
        : 'bg-[#143087]';
  return (
    <div className="relative flex h-20 w-20 items-center justify-center">
      {tone === 'blue' && (
        <>
          <span
            className={cn(
              'absolute inset-0 rounded-full opacity-30',
              bg,
              'motion-safe:animate-geo-ring'
            )}
          />
          <span
            className={cn(
              'absolute inset-0 rounded-full opacity-20',
              bg,
              'motion-safe:animate-geo-ring [animation-delay:0.8s]'
            )}
          />
        </>
      )}
      <span
        className={cn(
          'relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg',
          bg,
          tone !== 'blue' && 'motion-safe:animate-geo-pop'
        )}
      >
        <Icon className="h-8 w-8" />
      </span>
    </div>
  );
}

export default function BulkEditModal({
  selection,
  count,
  filters,
  names,
  onCompleted,
}: BulkEditModalProps) {
  const { t, i18n } = useTranslation();
  const uiLang: GeoLang = i18n.language?.startsWith('ar') ? 'ar' : 'en';
  const { closeModal } = useModal();
  const setJob = useSetAtom(geoBulkJobAtom);
  const bulk = useBulkUpdateGeoRegions();

  const [stage, setStage] = useState<Stage>('form');
  const [form, setForm] = useState<BulkFormValues>(EMPTY_BULK_FORM);
  const [codes, setCodes] = useState<Record<string, BulkErrorCode>>({});
  const [serverMsgs, setServerMsgs] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [result, setResult] = useState<GeoRegionBulkResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [previewLang, setPreviewLang] = useState<GeoLang>(uiLang);
  const [couponCode, setCouponCode] = useState('');

  const regionsLabel = (n: number) =>
    t('geo_bulk_regions_count', { defaultValue: '{{count}} regions', count: n });

  const patch = (next: Partial<BulkFormValues>, ...clear: string[]) => {
    setForm((prev) => ({ ...prev, ...next }));
    if (clear.length) {
      setCodes((prev) => {
        const copy = { ...prev };
        clear.forEach((k) => delete copy[k]);
        delete copy.fields;
        return copy;
      });
      setServerMsgs((prev) => {
        const copy = { ...prev };
        clear.forEach((k) => delete copy[k]);
        return copy;
      });
    }
  };

  const codeText = (code: BulkErrorCode): string => {
    switch (code) {
      case 'required':
        return t('geo_required', 'This field is required');
      case 'coupon_required':
        return t('geo_bulk_coupon_required', 'Pick a coupon to link');
      case 'too_long':
        return t('geo_too_long_generic', 'Text is too long');
      case 'priority_invalid':
        return t(
          'geo_priority_invalid',
          'Priority must be a whole number between 0 and 1,000,000'
        );
      case 'expires_future':
        return t('geo_bulk_expires_future', 'Expiry must be a future date');
      case 'expires_required':
        return t(
          'geo_bulk_expires_required',
          'Pick an expiry date or choose "No expiry"'
        );
      default:
        return t(
          'geo_bulk_none_selected',
          'Turn on at least one section to change'
        );
    }
  };

  const err = (key: string): string | undefined =>
    serverMsgs[key] ?? (codes[key] ? codeText(codes[key]) : undefined);

  const sections = enabledSections(form);

  const goConfirm = () => {
    const found = validateBulkForm(form);
    setCodes(found);
    setServerMsgs({});
    setGeneral(null);
    if (Object.keys(found).length > 0) return;
    setStage('confirm');
  };

  const run = async () => {
    const fields = buildBulkFields(form);
    const payload: GeoRegionBulkPayload = selection.allMatching
      ? {
          filters,
          exclude_ids: selection.excluded,
          expected_total: count,
          fields,
        }
      : { ids: selection.ids, fields };

    setRunError(null);
    setStage('running');
    setJob({ phase: 'running', scope: selection, flash: null });
    try {
      const res = await bulk.mutateAsync(payload);
      setResult(res);
      setJob({
        phase: 'idle',
        scope: null,
        flash: res.updated > 0 ? selection : null,
      });
      setStage('result');
      onCompleted(res);
    } catch (e: any) {
      setJob({ phase: 'idle', scope: null, flash: null });
      const status = e?.response?.status;
      const serverErrors = e?.response?.data?.errors;
      if (status === 422 && serverErrors) {
        const mapped = mapServerBulkErrors(serverErrors);
        setServerMsgs(mapped.fieldMessages);
        setGeneral(mapped.general);
        setCodes({});
        setStage('form');
        return;
      }
      setRunError(
        status === 409
          ? t(
              'geo_bulk_err_conflict',
              'The list changed while you were editing. Close this window, review the selection and try again.'
            )
          : e?.message ||
              t('geo_bulk_err_generic', 'Could not update the regions.')
      );
      setStage('error');
    }
  };

  // ── Summary rows for the confirm step ────────────────────────────────
  const summary = useMemo(() => {
    const rows: { icon: React.ComponentType<{ className?: string }>; label: string; value: React.ReactNode; warn?: string }[] = [];
    if (form.notifyOn) {
      rows.push({
        icon: PiBellSimpleRingingFill,
        label: t('geo_bulk_sec_notify', 'Notification text'),
        value: (
          <div className="space-y-1">
            {LANGS.map(({ key }) => (
              <p key={key} dir={key === 'ar' ? 'rtl' : 'ltr'} className="text-start">
                <b>{form.pushTitle[key].trim()}</b>
                <span className="text-gray-500"> — {form.pushBody[key].trim()}</span>
              </p>
            ))}
          </div>
        ),
      });
    }
    if (form.couponOn) {
      rows.push({
        icon: PiTicketBold,
        label: t('geo_field_coupon', 'Coupon'),
        value: (
          <b>
            {couponCode || t('geo_bulk_coupon_set', 'The selected coupon')}
          </b>
        ),
        warn: t(
          'geo_bulk_warn_coupon_replace',
          'This replaces the coupon on every selected region.'
        ),
      });
    }
    if (form.priorityOn) {
      rows.push({
        icon: PiSortAscendingBold,
        label: t('geo_field_priority', 'Priority'),
        value: <b>{Number(form.priority)}</b>,
      });
    }
    if (form.activeOn) {
      rows.push({
        icon: PiToggleLeftBold,
        label: t('geo_field_active', 'Active'),
        value: (
          <b>
            {form.isActive
              ? t('geo_status_active', 'Active')
              : t('geo_status_inactive', 'Inactive')}
          </b>
        ),
        warn:
          form.isActive && !form.expiresOn
            ? t(
                'geo_bulk_warn_expired_skip',
                'Expired regions stay inactive unless you also set a new expiry date.'
              )
            : undefined,
      });
    }
    if (form.expiresOn) {
      rows.push({
        icon: PiClockCountdownBold,
        label: t('geo_field_expires', 'Expires at'),
        value:
          form.noExpiry || !form.expiresAt ? (
            <b>{t('geo_no_expiry', 'No expiry')}</b>
          ) : (
            <b>
              {form.expiresAt.toLocaleString(uiLang === 'ar' ? 'ar-SA' : 'en-GB', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </b>
          ),
        warn:
          form.noExpiry
            ? t(
                'geo_bulk_warn_expiry_clear',
                'The expiry date will be removed from every selected region.'
              )
            : undefined,
      });
    }
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, uiLang, couponCode]);

  const locked = stage === 'running';

  const header = (
    <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] shadow">
          <PiPencilSimpleLineBold className="h-5 w-5 text-white" />
        </div>
        <div>
          <h4 className="text-lg font-bold text-gray-900">
            {t('geo_bulk_title', 'Bulk edit regions')}
          </h4>
          <p className="mt-0.5 text-xs text-gray-500">
            {t('geo_bulk_subtitle', {
              defaultValue: 'Applies to {{regions}}. The region area and name are not changed.',
              regions: regionsLabel(count),
            })}
          </p>
        </div>
      </div>
      <ActionIcon
        size="sm"
        variant="text"
        onClick={closeModal}
        disabled={locked}
        aria-label={t('geo_cancel', 'Cancel')}
      >
        <PiXBold className="h-auto w-5" />
      </ActionIcon>
    </div>
  );

  // ── RUNNING ──────────────────────────────────────────────────────────
  if (stage === 'running') {
    return (
      <div className="flex flex-col" aria-busy="true">
        {/* the global modal reads this to ignore overlay click / Esc */}
        <span data-modal-locked className="hidden" />
        {header}
        <div className="flex flex-col items-center px-8 py-12 text-center">
          <PulseIcon icon={PiPencilSimpleLineBold} tone="blue" />
          <h5 className="mt-6 text-lg font-bold text-gray-900" aria-live="polite">
            {t('geo_bulk_updating', {
              defaultValue: 'Updating {{regions}}…',
              regions: regionsLabel(count),
            })}
          </h5>
          <p className="mt-1 text-sm text-gray-500">
            {t(
              'geo_bulk_updating_hint',
              'Please keep this window open until it finishes.'
            )}
          </p>
          <div
            className="relative mt-6 h-2 w-full max-w-sm overflow-hidden rounded-full bg-gray-100"
            role="progressbar"
            aria-label={t('geo_bulk_updating_short', 'Updating…')}
          >
            <span className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-[#143087] to-[#5b7bd8] motion-safe:animate-geo-bar" />
          </div>
          <div className="mt-6 flex max-w-md flex-wrap justify-center gap-2">
            {summary.map((row, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#143087]"
              >
                <row.icon className="h-3.5 w-3.5" />
                {row.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── RESULT ───────────────────────────────────────────────────────────
  if (stage === 'result' && result) {
    const allGood = result.failed === 0 && result.skipped === 0;
    const none = result.updated === 0;
    const problems: GeoRegionBulkFailure[] = result.failures ?? [];
    return (
      <div className="flex flex-col">
        {header}
        <div className="flex flex-col items-center px-8 pb-2 pt-10 text-center">
          <PulseIcon
            icon={none ? PiWarningBold : PiCheckBold}
            tone={none ? 'amber' : allGood ? 'green' : 'amber'}
          />
          <h5 className="mt-5 text-lg font-bold text-gray-900">
            {allGood
              ? t('geo_bulk_done_all', {
                  defaultValue: '{{regions}} updated',
                  regions: regionsLabel(result.updated),
                })
              : t('geo_bulk_done_partial', {
                  defaultValue: '{{updated}} of {{matched}} updated',
                  updated: result.updated,
                  matched: result.matched,
                })}
          </h5>
          <div className="mt-5 grid w-full max-w-md grid-cols-3 gap-3">
            {[
              { k: 'updated', n: result.updated, c: 'text-green-700 bg-green-50', l: t('geo_bulk_stat_updated', 'Updated') },
              { k: 'skipped', n: result.skipped, c: 'text-amber-700 bg-amber-50', l: t('geo_bulk_stat_skipped', 'Skipped') },
              { k: 'failed', n: result.failed, c: 'text-red-700 bg-red-50', l: t('geo_bulk_stat_failed', 'Failed') },
            ].map((s) => (
              <div key={s.k} className={cn('rounded-xl px-3 py-3', s.c)}>
                <p className="text-2xl font-bold tabular-nums">{s.n}</p>
                <p className="text-xs font-medium">{s.l}</p>
              </div>
            ))}
          </div>
        </div>

        {problems.length > 0 && (
          <details className="mx-6 mt-4 rounded-xl border border-gray-200 bg-gray-50/60" open={problems.length <= 5}>
            <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-gray-800">
              {t('geo_bulk_problems', {
                defaultValue: 'Regions that were not updated ({{count}})',
                count: problems.length,
              })}
            </summary>
            <ul className="max-h-56 divide-y divide-gray-100 overflow-y-auto px-4 pb-2 text-sm">
              {problems.map((f) => (
                <li key={`${f.id}-${f.reason}`} className="flex items-start gap-2 py-2">
                  <PiWarningCircleFill className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900" dir="auto">
                      {names[f.id] || `#${f.id}`}
                    </p>
                    <p className="text-xs text-gray-600" dir="auto">
                      {resolveLocalizedName(f.message, uiLang) ||
                        t(`geo_bulk_reason_${f.reason}`, f.reason)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="mt-6 flex justify-end border-t border-gray-100 bg-gray-50/80 px-6 py-4">
          <Button onClick={closeModal} className="bg-[#143087] hover:bg-[#0F2466]">
            {t('geo_bulk_done_btn', 'Done')}
          </Button>
        </div>
      </div>
    );
  }

  // ── ERROR ────────────────────────────────────────────────────────────
  if (stage === 'error') {
    return (
      <div className="flex flex-col">
        {header}
        <div className="flex flex-col items-center px-8 py-10 text-center">
          <PulseIcon icon={PiWarningBold} tone="amber" />
          <h5 className="mt-5 text-lg font-bold text-gray-900">
            {t('geo_bulk_err_title', 'Nothing was changed')}
          </h5>
          <p className="mt-1 max-w-md text-sm text-gray-600">{runError}</p>
        </div>
        <div className="flex justify-end gap-3 border-t border-gray-100 bg-gray-50/80 px-6 py-4">
          <Button variant="outline" onClick={closeModal}>
            {t('geo_cancel', 'Cancel')}
          </Button>
          <Button onClick={run} className="bg-[#143087] hover:bg-[#0F2466]">
            {t('geo_retry', 'Retry')}
          </Button>
        </div>
      </div>
    );
  }

  // ── CONFIRM ──────────────────────────────────────────────────────────
  if (stage === 'confirm') {
    return (
      <div className="flex flex-col">
        {header}
        <div className="space-y-4 px-6 py-5">
          <div className="flex items-center gap-3 rounded-xl bg-blue-50 px-4 py-3">
            <span className="flex h-10 min-w-[2.5rem] items-center justify-center rounded-lg bg-[#143087] px-2 text-lg font-bold text-white">
              {count}
            </span>
            <p className="text-sm font-medium text-[#143087]">
              {t('geo_bulk_confirm_title', {
                defaultValue: 'These changes will be applied to {{regions}}:',
                regions: regionsLabel(count),
              })}
            </p>
          </div>
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
            {summary.map((row, i) => (
              <li key={i} className="flex items-start gap-3 px-4 py-3 text-sm">
                <row.icon className="mt-0.5 h-4 w-4 shrink-0 text-[#143087]" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {row.label}
                  </p>
                  <div className="mt-0.5 text-gray-900">{row.value}</div>
                  {row.warn && (
                    <p className="mt-1.5 flex items-start gap-1.5 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-800">
                      <PiInfoBold className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {row.warn}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-gray-500">
            {t(
              'geo_bulk_confirm_hint',
              'Fields you did not switch on are left as they are. This cannot be undone in one step.'
            )}
          </p>
        </div>
        <div className="flex justify-between gap-3 border-t border-gray-100 bg-gray-50/80 px-6 py-4">
          <Button variant="outline" onClick={() => setStage('form')}>
            <PiArrowLeftBold className="me-1.5 h-4 w-4 rtl:rotate-180" />
            {t('geo_bulk_back', 'Back')}
          </Button>
          <Button onClick={run} className="bg-[#143087] hover:bg-[#0F2466]">
            <PiCheckBold className="me-1.5 h-4 w-4" />
            {t('geo_bulk_apply', {
              defaultValue: 'Update {{regions}}',
              regions: regionsLabel(count),
            })}
          </Button>
        </div>
      </div>
    );
  }

  // ── FORM ─────────────────────────────────────────────────────────────
  return (
    <div className="flex max-h-[90vh] flex-col">
      {header}

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-gray-50/40 px-6 py-5">
        <p className="flex items-start gap-2 text-sm text-gray-600">
          <PiInfoBold className="mt-0.5 h-4 w-4 shrink-0 text-[#143087]" />
          {t(
            'geo_bulk_intro',
            'Switch on only what you want to change. Everything left off stays as it is on each region.'
          )}
        </p>

        {general && (
          <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            <PiWarningBold className="mt-0.5 h-4 w-4 shrink-0" />
            {general}
          </div>
        )}

        {/* Notification text */}
        <SectionCard
          icon={PiBellSimpleRingingFill}
          title={t('geo_bulk_sec_notify', 'Notification text')}
          description={t(
            'geo_bulk_sec_notify_hint',
            'Title and body, in both languages'
          )}
          enabled={form.notifyOn}
          onToggle={() => patch({ notifyOn: !form.notifyOn })}
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {LANGS.map(({ key, label }) => {
              const isAr = key === 'ar';
              return (
                <div key={key} className="space-y-3 rounded-lg border border-gray-200 bg-gray-50/50 p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</p>
                  <div>
                    <div className="flex items-center justify-between">
                      <label className={labelCls}>
                        {t('geo_field_push_title', 'Notification title')}{' '}
                        <span className="text-red-500">*</span>
                      </label>
                      <CharCounter value={form.pushTitle[key]} max={MAX_TITLE} />
                    </div>
                    <Input
                      dir={isAr ? 'rtl' : 'ltr'}
                      placeholder={isAr ? 'خصم 20% قريب منك' : '20% off near you'}
                      value={form.pushTitle[key]}
                      onChange={(e) =>
                        patch(
                          { pushTitle: { ...form.pushTitle, [key]: e.target.value } as GeoBilingual },
                          `push_title.${key}`
                        )
                      }
                      error={err(`push_title.${key}`)}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label className={labelCls}>
                        {t('geo_field_push_body', 'Notification body')}{' '}
                        <span className="text-red-500">*</span>
                      </label>
                      <CharCounter value={form.pushBody[key]} max={MAX_BODY} />
                    </div>
                    <Textarea
                      dir={isAr ? 'rtl' : 'ltr'}
                      rows={3}
                      placeholder={
                        isAr
                          ? 'احجز جلستك النهارده بكود SUMMER20'
                          : 'Book today with code SUMMER20'
                      }
                      value={form.pushBody[key]}
                      onChange={(e) =>
                        patch(
                          { pushBody: { ...form.pushBody, [key]: e.target.value } as GeoBilingual },
                          `push_body.${key}`
                        )
                      }
                      error={err(`push_body.${key}`)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('geo_section_preview', 'Notification preview')}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
                {LANGS.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreviewLang(key)}
                    className={cn(
                      'rounded-md px-2.5 py-0.5 text-xs font-medium transition',
                      previewLang === key
                        ? 'bg-[#143087] text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    )}
                  >
                    {key.toUpperCase()}
                    <span className="sr-only"> {label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div
              dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
              className="max-w-md rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-white">
                  <PiBellSimpleRingingFill className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    {form.pushTitle[previewLang] ||
                      t('geo_preview_title_ph', 'Notification title')}
                  </p>
                  <p className="mt-0.5 break-words text-sm text-gray-600">
                    {form.pushBody[previewLang] ||
                      t('geo_preview_body_ph', 'Notification body appears here.')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Coupon */}
        <SectionCard
          icon={PiTicketBold}
          title={t('geo_field_coupon', 'Coupon')}
          description={t('geo_bulk_sec_coupon_hint', 'Link one coupon to all selected regions')}
          enabled={form.couponOn}
          onToggle={() => patch({ couponOn: !form.couponOn })}
        >
          <CouponSelect
            value={form.couponId}
            onChange={(id, coupon) => {
              setCouponCode(coupon?.code ?? '');
              patch({ couponId: id }, 'market_coupon_id');
            }}
            lang={uiLang}
            allowNone={false}
            error={err('market_coupon_id')}
          />
        </SectionCard>

        {/* Priority */}
        <SectionCard
          icon={PiSortAscendingBold}
          title={t('geo_field_priority', 'Priority')}
          description={t(
            'geo_priority_hint',
            'The lower number wins when regions overlap.'
          )}
          enabled={form.priorityOn}
          onToggle={() => patch({ priorityOn: !form.priorityOn })}
        >
          <Input
            type="number"
            min={0}
            max={MAX_PRIORITY}
            value={form.priority}
            onChange={(e) => patch({ priority: e.target.value }, 'priority')}
            error={err('priority')}
          />
        </SectionCard>

        {/* Active */}
        <SectionCard
          icon={PiToggleLeftBold}
          title={t('geo_field_active', 'Active')}
          description={t(
            'geo_active_hint',
            'Only active regions reach the mobile app.'
          )}
          enabled={form.activeOn}
          onToggle={() => patch({ activeOn: !form.activeOn })}
        >
          <div className="flex items-center gap-3">
            <Switch
              checked={form.isActive}
              onChange={() => patch({ isActive: !form.isActive }, 'is_active')}
            />
            <Text className="text-sm font-medium text-gray-900">
              {form.isActive
                ? t('geo_bulk_turn_on', 'Activate all selected regions')
                : t('geo_bulk_turn_off', 'Stop all selected regions')}
            </Text>
          </div>
          {err('is_active') && (
            <p className="text-sm text-red-500">{err('is_active')}</p>
          )}
        </SectionCard>

        {/* Expiry */}
        <SectionCard
          icon={PiClockCountdownBold}
          title={t('geo_field_expires', 'Expires at')}
          description={t('geo_bulk_sec_expires_hint', 'Set one date, or clear the expiry')}
          enabled={form.expiresOn}
          onToggle={() => patch({ expiresOn: !form.expiresOn })}
        >
          <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
            {[
              { v: false, l: t('geo_bulk_expiry_set', 'Set a date') },
              { v: true, l: t('geo_no_expiry', 'No expiry') },
            ].map((o) => (
              <button
                key={String(o.v)}
                type="button"
                onClick={() => patch({ noExpiry: o.v }, 'expires_at')}
                className={cn(
                  'rounded-md px-3 py-1 text-sm font-medium transition',
                  form.noExpiry === o.v
                    ? 'bg-[#143087] text-white'
                    : 'text-gray-600 hover:text-gray-900'
                )}
              >
                {o.l}
              </button>
            ))}
          </div>
          {!form.noExpiry && (
            <div>
              <DatePicker
                selected={form.expiresAt ?? undefined}
                onChange={(date: Date | null) =>
                  patch({ expiresAt: date ?? null }, 'expires_at')
                }
                showTimeSelect
                minDate={new Date()}
                dateFormat="yyyy-MM-dd HH:mm"
                placeholderText={t('geo_bulk_pick_date', 'Pick a date and time')}
                inputProps={{ className: 'w-full' }}
              />
            </div>
          )}
          {err('expires_at') && (
            <p className="text-sm text-red-500">{err('expires_at')}</p>
          )}
          {form.noExpiry && (
            <p className="flex items-start gap-1.5 rounded-md bg-amber-50 px-2.5 py-2 text-xs text-amber-800">
              <PiInfoBold className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t(
                'geo_bulk_warn_expiry_clear',
                'The expiry date will be removed from every selected region.'
              )}
            </p>
          )}
        </SectionCard>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/80 px-6 py-4">
        <p className="text-xs text-gray-500" aria-live="polite">
          {codes.fields
            ? <span className="text-red-600">{codeText('none_selected')}</span>
            : t('geo_bulk_sections_on', {
                defaultValue: '{{count}} section(s) to change',
                count: sections,
              })}
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={closeModal}>
            {t('geo_cancel', 'Cancel')}
          </Button>
          <Button
            onClick={goConfirm}
            disabled={sections === 0}
            className="bg-[#143087] hover:bg-[#0F2466]"
          >
            {t('geo_bulk_continue', 'Review changes')}
          </Button>
        </div>
      </div>
    </div>
  );
}
