'use client';

import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import type { CommissionType, InfluencerDeal, RewardCalculation } from '@/types/referrals';
import cn from '@/utils/class-names';
import { formatMoney, formatNumber } from './format';
import { FieldError } from './ui';

export type CommissionValues = { type: CommissionType; percent: string; amount: string; cap: string };

const EXAMPLE_BOOKING = 500;

const text = (value: number | null | undefined) => (value === null || value === undefined ? '' : String(value));

export function commissionValues(deal?: InfluencerDeal): CommissionValues {
  return {
    type: deal?.commission_type ?? 'fixed',
    percent: text(deal?.commission_percent),
    amount: text(deal?.fixed_amount),
    cap: text(deal?.budget_cap),
  };
}

const toNumber = (value: string) => (value.trim() === '' ? null : Number(value));

/** API fields for a new code. */
export function commissionPayload(values: CommissionValues): Record<string, unknown> {
  return {
    commission_type: values.type,
    ...(values.type === 'percent'
      ? { commission_percent: toNumber(values.percent) }
      : { fixed_amount: toNumber(values.amount) }),
    budget_cap: toNumber(values.cap),
  };
}

/** Only what changed, for an existing code. */
export function commissionChanges(deal: InfluencerDeal, values: CommissionValues): Record<string, unknown> {
  const before = commissionPayload(commissionValues(deal));
  return Object.fromEntries(Object.entries(commissionPayload(values)).filter(([key, value]) => before[key] !== value));
}

/** "10%" or "40.00 SAR": what the code pays, for lists. */
export function commissionShort(deal: InfluencerDeal, locale: string): string {
  return deal.commission_type === 'percent'
    ? `${formatNumber(deal.commission_percent, locale)}%`
    : formatMoney(deal.fixed_amount, locale);
}

/** What the influencer earns and the most they can earn, in words. */
export function CommissionSentence({ values }: { values: CommissionValues }) {
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const isPercent = values.type === 'percent';
  const value = Number(isPercent ? values.percent : values.amount);
  const cap = Number(values.cap);
  if (!(value > 0) || (isPercent && value > 100)) return null;

  return (
    <>
      {isPercent
        ? t('deal_sentence_percent', {
            percent: formatNumber(value, locale),
            booking: formatMoney(EXAMPLE_BOOKING, locale),
            amount: formatMoney(cap > 0 ? Math.min(cap, (EXAMPLE_BOOKING * value) / 100) : (EXAMPLE_BOOKING * value) / 100, locale),
          })
        : t('deal_sentence', { amount: formatMoney(value, locale) })}{' '}
      {!(cap > 0)
        ? t('deal_sentence_no_limit')
        : isPercent
          ? t('deal_sentence_limit_percent', { limit: formatMoney(cap, locale) })
          : t('deal_sentence_limit', {
              limit: formatMoney(cap, locale),
              friends: formatNumber(Math.floor(cap / value), locale),
            })}
    </>
  );
}

/** How a percentage reward was worked out. Nothing for fixed amounts. */
export function CalculationNote({ calculation }: { calculation: RewardCalculation | null | undefined }) {
  const { t, i18n } = useTranslation('referrals');
  if (calculation?.type !== 'percent') return null;
  return (
    <span className="text-xs text-gray-500">
      {t('calculation_percent', {
        percent: formatNumber(calculation.percent, i18n.language),
        amount: formatMoney(calculation.base_amount, i18n.language),
      })}
      {calculation.limited && ` · ${t('calculation_limited')}`}
    </span>
  );
}

/** Fixed amount or percentage, the value, and the most the influencer can earn. */
export function CommissionFields({
  values,
  onChange,
  errors,
  errorPrefix = '',
  deal,
}: {
  values: CommissionValues;
  onChange: (values: CommissionValues) => void;
  errors: Record<string, string>;
  errorPrefix?: string;
  deal?: InfluencerDeal;
}) {
  const { t } = useTranslation('referrals');
  const groupId = useId();
  const set = (patch: Partial<CommissionValues>) => onChange({ ...values, ...patch });
  const error = (key: string) => errors[`${errorPrefix}${key}`];
  const isPercent = values.type === 'percent';
  const changes = deal ? commissionChanges(deal, values) : {};
  const rateChanged = ['commission_type', 'commission_percent', 'fixed_amount'].some((key) => key in changes);

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-labelledby={groupId}>
        <span id={groupId} className="mb-1.5 block text-sm font-medium text-gray-900">
          {t('field_commission_type')}
        </span>
        <div className="grid gap-2 sm:grid-cols-2">
          {(['fixed', 'percent'] as const).map((type) => (
            <label
              key={type}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border p-3',
                values.type === type ? 'border-[#143087] bg-[#143087]/5 ring-1 ring-[#143087]' : 'border-gray-200'
              )}
            >
              <input
                type="radio"
                name={groupId}
                value={type}
                checked={values.type === type}
                onChange={() => set({ type })}
                className="mt-0.5 h-4 w-4 text-[#143087]"
              />
              <span>
                <span className="block text-sm font-semibold text-gray-900">{t(`commission_${type}`)}</span>
                <span className="mt-0.5 block text-xs leading-5 text-gray-500">{t(`commission_${type}_hint`)}</span>
              </span>
            </label>
          ))}
        </div>
        <FieldError message={error('commission_type')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          {isPercent ? (
            <Input
              key="percent"
              type="number"
              step="0.01"
              min={0}
              max={100}
              label={t('field_commission_percent')}
              value={values.percent}
              suffix="%"
              onChange={(e) => set({ percent: e.target.value })}
            />
          ) : (
            <Input
              key="amount"
              type="number"
              step="0.01"
              min={0}
              label={t('field_fixed_amount')}
              value={values.amount}
              suffix={t('unit_sar')}
              onChange={(e) => set({ amount: e.target.value })}
            />
          )}
          <FieldError message={error(isPercent ? 'commission_percent' : 'fixed_amount')} />
        </div>
        <div>
          <Input
            type="number"
            step="0.01"
            min={0}
            label={t('field_budget_cap')}
            placeholder={t('no_limit')}
            value={values.cap}
            suffix={t('unit_sar')}
            onChange={(e) => set({ cap: e.target.value })}
            helperText={t('budget_cap_hint')}
          />
          <FieldError message={error('budget_cap')} />
        </div>
      </div>
      <p className="rounded-md bg-[#143087]/5 p-3 text-sm leading-6 text-gray-800 empty:hidden">
        <CommissionSentence values={values} />
      </p>
      {rateChanged && <p className="text-xs text-amber-700">{t('commission_new_friends_only')}</p>}
    </div>
  );
}
