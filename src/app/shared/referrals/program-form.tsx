'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { routes } from '@/config/routes';
import { serverFieldErrors, useUpdateReferralProgram } from '@/framework/referrals';
import type { ReferralProgram } from '@/types/referrals';
import { formatNumber } from './format';
import { NumberSetting, SaveBar, SettingGroup, SettingRow } from './settings-layout';
import { FieldError, selectCls } from './ui';

type Values = {
  is_active: boolean;
  referrer_reward_type: string;
  referrer_reward_value: string;
  reward_expiry_days: string;
  invitee_benefit_type: string;
  invitee_benefit_value: string;
  invitee_max_discount: string;
  invitee_benefit_days: string;
  min_booking_amount: string;
  required_sessions: string;
  hold_days: string;
  referral_expiry_days: string;
  monthly_cap: string;
  terms_ar: string;
  terms_en: string;
};

const NUMBER_FIELDS = [
  'referrer_reward_value',
  'reward_expiry_days',
  'invitee_benefit_value',
  'invitee_max_discount',
  'invitee_benefit_days',
  'min_booking_amount',
  'required_sessions',
  'hold_days',
  'referral_expiry_days',
  'monthly_cap',
] as const;

const str = (v: number | string | null | undefined) => (v === null || v === undefined ? '' : String(v));

function toValues(p: ReferralProgram): Values {
  return {
    is_active: p.is_active,
    referrer_reward_type: p.referrer_reward_type ?? '',
    referrer_reward_value: str(p.referrer_reward_value),
    reward_expiry_days: str(p.reward_expiry_days),
    invitee_benefit_type: p.invitee_benefit_type ?? '',
    invitee_benefit_value: str(p.invitee_benefit_value),
    invitee_max_discount: str(p.invitee_max_discount),
    invitee_benefit_days: str(p.invitee_benefit_days),
    min_booking_amount: str(p.min_booking_amount),
    required_sessions: str(p.required_sessions),
    hold_days: str(p.hold_days),
    referral_expiry_days: str(p.referral_expiry_days),
    monthly_cap: str(p.monthly_cap),
    terms_ar: p.terms_text?.ar ?? '',
    terms_en: p.terms_text?.en ?? '',
  };
}

/** Only the fields that changed, in the API's shape. */
function changedPayload(initial: Values, current: Values): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (initial.is_active !== current.is_active) out.is_active = current.is_active;
  (['referrer_reward_type', 'invitee_benefit_type'] as const).forEach((key) => {
    if (initial[key] !== current[key]) out[key] = current[key] || null;
  });
  NUMBER_FIELDS.forEach((key) => {
    if (initial[key] !== current[key]) {
      out[key] = current[key].trim() === '' ? null : Number(current[key]);
    }
  });
  if (initial.terms_ar !== current.terms_ar || initial.terms_en !== current.terms_en) {
    out.terms_text = { ar: current.terms_ar.trim() || null, en: current.terms_en.trim() || null };
  }
  return out;
}

export default function ProgramForm({
  program,
  canSave,
}: {
  program: ReferralProgram;
  canSave: boolean;
}) {
  const { t, i18n } = useTranslation('referrals');
  const initial = useMemo(() => toValues(program), [program]);
  const [values, setValues] = useState<Values>(initial);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useUpdateReferralProgram();

  React.useEffect(() => setValues(initial), [initial]);

  const isInfluencer = program.referrer_type === 'influencer';
  const isClientInviter = program.referrer_type === 'client';
  const payload = changedPayload(initial, values);
  const dirty = Object.keys(payload).length > 0;
  const disabled = !canSave || save.isPending;

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      if (key === 'terms_ar' || key === 'terms_en') delete next.terms_text;
      return next;
    });
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!dirty) return;
    save.mutate(
      { key: program.key, data: { ...payload, reason: reason.trim() || null } },
      {
        onSuccess: () => {
          setReason('');
          setErrors({});
        },
        onError: (err) => setErrors(serverFieldErrors(err)),
      }
    );
  };

  const number = (key: (typeof NUMBER_FIELDS)[number], unit: string, options: { placeholder?: string } = {}) => (
    <NumberSetting
      key={key}
      label={t(`field_${key}`)}
      hint={t(`field_${key}_hint`, { defaultValue: '' })}
      unit={unit}
      error={errors[key]}
      value={values[key]}
      disabled={disabled}
      placeholder={options.placeholder}
      onChange={(value) => set(key, value)}
    />
  );

  const typeSelect = (key: 'referrer_reward_type' | 'invitee_benefit_type', options: string[]) => (
    <SettingRow label={t(`field_${key}`)} error={errors[key]} htmlFor={`${program.key}-${key}`}>
      <select
        id={`${program.key}-${key}`}
        className={`${selectCls} w-full`}
        value={values[key]}
        disabled={disabled}
        onChange={(e) => {
          set(key, e.target.value);
          // The maximum discount only exists for percentages, and its field is hidden otherwise.
          if (key === 'invitee_benefit_type' && e.target.value !== 'percent') set('invitee_max_discount', '');
        }}
      >
        <option value="">—</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {t(`type_${option}`, { defaultValue: option })}
          </option>
        ))}
      </select>
    </SettingRow>
  );

  const isPercent = values.invitee_benefit_type === 'percent';

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="rounded-lg border border-gray-200 bg-white px-4 py-3.5">
        <Switch
          label={t('field_is_active')}
          checked={values.is_active}
          disabled={disabled}
          onChange={(e) => set('is_active', e.target.checked)}
        />
        <p className="mt-1 text-xs text-gray-500">{t('program_active_hint')}</p>
        <FieldError message={errors.is_active} />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <SettingGroup
          step={formatNumber(1, i18n.language)}
          title={t('program_friend_coupon')}
          description={t('program_friend_coupon_hint')}
        >
          {typeSelect('invitee_benefit_type', program.allowed_benefit_types)}
          {number('invitee_benefit_value', isPercent ? '%' : t('unit_sar'))}
          {isPercent && number('invitee_max_discount', t('unit_sar'))}
          {number('invitee_benefit_days', t('unit_days'))}
        </SettingGroup>

        <SettingGroup
          step={formatNumber(2, i18n.language)}
          title={t('program_rules')}
          description={t('program_rules_hint')}
        >
          {number('min_booking_amount', t('unit_sar'))}
          {number('required_sessions', t('unit_sessions'))}
          {number('referral_expiry_days', t('unit_days'))}
        </SettingGroup>
      </div>

      <SettingGroup
        step={formatNumber(3, i18n.language)}
        title={t('program_inviter_reward')}
        description={isInfluencer ? undefined : t('program_inviter_reward_hint')}
      >
        {isInfluencer ? (
          <p className="py-3.5 text-sm text-gray-600">
            {t('program_influencer_reward_hint')}{' '}
            <Link href={routes.referrals.influencers} className="text-[#143087] underline">
              {t('flow_open_influencers')}
            </Link>
          </p>
        ) : (
          <>
            {/* One option is not a choice: show the type only when there is something to pick. */}
            {(program.allowed_reward_types.length > 1 || !values.referrer_reward_type || errors.referrer_reward_type) &&
              typeSelect('referrer_reward_type', program.allowed_reward_types)}
            {number('referrer_reward_value', values.referrer_reward_type === 'commission_discount' ? '%' : t('unit_sar'))}
            {isClientInviter && number('reward_expiry_days', t('unit_days'))}
          </>
        )}
        {number('hold_days', t('unit_days'))}
        {number('monthly_cap', t('unit_rewards'), { placeholder: t('no_limit') })}
      </SettingGroup>

      <SettingGroup
        step={formatNumber(4, i18n.language)}
        title={t('program_terms')}
        description={t('program_terms_hint')}
      >
        <div className="grid gap-4 py-4 sm:grid-cols-2">
          <Textarea
            label={t('field_terms_ar')}
            dir="rtl"
            rows={5}
            value={values.terms_ar}
            disabled={disabled}
            onChange={(e) => set('terms_ar', e.target.value)}
          />
          <Textarea
            label={t('field_terms_en')}
            dir="ltr"
            rows={5}
            value={values.terms_en}
            disabled={disabled}
            onChange={(e) => set('terms_en', e.target.value)}
          />
          <FieldError message={errors.terms_text || errors['terms_text.ar'] || errors['terms_text.en']} />
        </div>
      </SettingGroup>

      {canSave && (
        <SaveBar
          dirty={dirty}
          pending={save.isPending}
          reason={reason}
          onReason={setReason}
          reasonError={errors.reason}
          onReset={() => {
            setValues(initial);
            setReason('');
            setErrors({});
          }}
          updatedAt={program.updated_at}
          updatedBy={program.updated_by_user}
        />
      )}
    </form>
  );
}
