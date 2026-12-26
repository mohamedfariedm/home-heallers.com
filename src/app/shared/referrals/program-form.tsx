'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { routes } from '@/config/routes';
import { serverFieldErrors, useUpdateReferralProgram } from '@/framework/referrals';
import type { ReferralProgram } from '@/types/referrals';
import { formatDate, localized } from './format';
import { FieldError, ReasonField, selectCls } from './ui';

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

  const numberInput = (key: (typeof NUMBER_FIELDS)[number], hint?: string) => (
    <div>
      <Input
        type="number"
        step="any"
        min={0}
        label={t(`field_${key}`)}
        value={values[key]}
        disabled={disabled}
        onChange={(e) => set(key, e.target.value)}
        helperText={hint}
      />
      <FieldError message={errors[key]} />
    </div>
  );

  const typeSelect = (
    key: 'referrer_reward_type' | 'invitee_benefit_type',
    options: string[]
  ) => (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-900">{t(`field_${key}`)}</label>
      <select
        className={`${selectCls} w-full`}
        value={values[key]}
        disabled={disabled}
        onChange={(e) => set(key, e.target.value)}
      >
        <option value="">—</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {t(`type_${option}`, { defaultValue: option })}
          </option>
        ))}
      </select>
      <FieldError message={errors[key]} />
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <Switch
          label={t('field_is_active')}
          checked={values.is_active}
          disabled={disabled}
          onChange={(e) => set('is_active', e.target.checked)}
        />
        <FieldError message={errors.is_active} />
        <p className="mt-1 text-xs text-gray-500">{t('program_active_hint')}</p>
      </div>

      <div>
        <h4 className="mb-3 text-sm font-semibold text-gray-800">{t('program_inviter_reward')}</h4>
        {isInfluencer ? (
          <p className="text-sm text-gray-500">
            {t('program_influencer_reward_hint')}{' '}
            <Link href={routes.referrals.influencers} className="text-[#143087] underline">
              {t('flow_open_influencers')}
            </Link>
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {typeSelect('referrer_reward_type', program.allowed_reward_types)}
            {numberInput('referrer_reward_value')}
            {isClientInviter && numberInput('reward_expiry_days')}
          </div>
        )}
      </div>

      <div>
        <h4 className="mb-3 text-sm font-semibold text-gray-800">{t('program_friend_coupon')}</h4>
        <div className="grid gap-4 sm:grid-cols-4">
          {typeSelect('invitee_benefit_type', program.allowed_benefit_types)}
          {numberInput('invitee_benefit_value')}
          {values.invitee_benefit_type === 'percent' && numberInput('invitee_max_discount')}
          {numberInput('invitee_benefit_days')}
        </div>
      </div>

      <div>
        <h4 className="mb-3 text-sm font-semibold text-gray-800">{t('program_rules')}</h4>
        <div className="grid gap-4 sm:grid-cols-3">
          {numberInput('min_booking_amount')}
          {numberInput('required_sessions')}
          {numberInput('hold_days')}
          {numberInput('referral_expiry_days')}
          {numberInput('monthly_cap', t('monthly_cap_hint'))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Textarea
          label={t('field_terms_ar')}
          dir="rtl"
          rows={4}
          value={values.terms_ar}
          disabled={disabled}
          onChange={(e) => set('terms_ar', e.target.value)}
        />
        <Textarea
          label={t('field_terms_en')}
          dir="ltr"
          rows={4}
          value={values.terms_en}
          disabled={disabled}
          onChange={(e) => set('terms_en', e.target.value)}
        />
      </div>
      <FieldError message={errors.terms_text || errors['terms_text.ar'] || errors['terms_text.en']} />

      <p className="text-xs text-gray-500">{t('program_new_invitations_only')}</p>

      {canSave && (
        <>
          <ReasonField value={reason} onChange={setReason} error={errors.reason} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-gray-500">
              {t('last_updated')}: {formatDate(program.updated_at, i18n.language)}
              {program.updated_by ? ` · ${t('by_user', { id: program.updated_by })}` : ''}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!dirty || save.isPending}
                onClick={() => {
                  setValues(initial);
                  setErrors({});
                }}
              >
                {t('reset')}
              </Button>
              <Button type="submit" disabled={!dirty} isLoading={save.isPending}>
                {t('save_program', { name: localized(program.label, i18n.language) })}
              </Button>
            </div>
          </div>
        </>
      )}
    </form>
  );
}
