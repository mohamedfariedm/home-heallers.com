'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { PiCheckCircleBold, PiWarningBold } from 'react-icons/pi';
import { routes } from '@/config/routes';
import { usePayouts, useReferralSettings } from '@/framework/referrals';
import type { ReferralOverview, ReferralProgram } from '@/types/referrals';
import cn from '@/utils/class-names';
import { formatMoney, formatNumber } from './format';
import type { ReferralPermissions } from './permissions';
import { Section } from './ui';

type FlowProgram = 'influencer_client' | 'client_client';
type Actor = 'team' | 'influencer' | 'client' | 'friend' | 'system';

interface FlowStep {
  key: string;
  actor: Actor;
  /** The value set today for this step, taken from the settings. */
  fact?: string | null;
  stat?: { value: string; label: string };
  link?: { href: string; label: string };
}

const linkCls =
  'inline-flex items-center rounded-md border border-[#143087]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#143087] hover:bg-[#143087]/5';

/** What is waiting for a person right now, whatever the selected dates are. */
export function WaitingForYou({ data, access }: { data: ReferralOverview; access: ReferralPermissions }) {
  const { t, i18n } = useTranslation('referrals');
  const approved = usePayouts('status=approved&per_page=1', access.payouts);

  const items = [
    { key: 'flags', count: data.open_flags, href: access.viewFlags ? routes.referrals.flags : undefined },
    {
      key: 'drafts',
      count: data.draft_payouts,
      href: access.payouts ? `${routes.referrals.payouts}?status=draft` : undefined,
    },
    {
      key: 'transfers',
      count: approved.data?.total ?? 0,
      href: `${routes.referrals.payouts}?status=approved`,
    },
  ].filter((item) => item.count > 0);

  if (items.length === 0) {
    // Never say "nothing is waiting" before the transfers count is known.
    if (access.payouts && !approved.isSuccess) return null;
    return (
      <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
        <PiCheckCircleBold className="h-5 w-5 shrink-0" />
        {t('waiting_none')}
      </div>
    );
  }

  return (
    <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <h3 className="mb-3 text-base font-semibold text-gray-900">{t('waiting_title')}</h3>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.key}
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-100 bg-white px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span className="min-w-[2rem] text-center text-xl font-semibold text-amber-700">
                {formatNumber(item.count, i18n.language)}
              </span>
              <div>
                <div className="text-sm font-medium text-gray-900">{t(`waiting_${item.key}`)}</div>
                <div className="text-xs text-gray-500">{t(`waiting_${item.key}_hint`)}</div>
              </div>
            </div>
            {item.href && (
              <Link href={item.href} className={linkCls}>
                {t(`waiting_${item.key}_action`)}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The whole program told in order, with the real numbers of each step. */
export function ProgramFlow({ data, access }: { data: ReferralOverview; access: ReferralPermissions }) {
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const [selected, setSelected] = useState<FlowProgram>('influencer_client');
  const { data: config } = useReferralSettings(access.viewSettings);

  const program = config?.programs.find((p) => p.key === selected);
  const numbers = data.by_program.find((p) => p.program_key === selected);
  const list = (extra: string) => `${routes.referrals.index}?program_key=${selected}${extra}`;
  const isOff = Boolean(config && program && (!config.settings.referral_enabled || !program.is_active));

  const claims = { value: formatNumber(numbers?.claims ?? 0, locale), label: t('stat_claims') };
  const qualified = { value: formatNumber(numbers?.qualified ?? 0, locale), label: t('stat_qualified') };
  const rewards = {
    value: formatMoney(numbers?.reward_amount ?? 0, locale, data.currency),
    label: t('stat_rewards_earned'),
  };
  const couponFact = program && couponText(program, locale, t);
  const bookingFact = program && bookingText(program, locale, t);

  const steps: FlowStep[] =
    selected === 'influencer_client'
      ? [
          {
            key: 'influencer_1',
            actor: 'team',
            link: access.viewInfluencers
              ? { href: routes.referrals.influencers, label: t('flow_open_influencers') }
              : undefined,
          },
          {
            key: 'influencer_2',
            actor: 'friend',
            fact: couponFact,
            stat: claims,
            link: { href: list(`&from=${data.from}&to=${data.to}`), label: t('flow_open_referrals') },
          },
          {
            key: 'influencer_3',
            actor: 'friend',
            fact: bookingFact,
            stat: qualified,
            link: { href: list('&status=qualified'), label: t('flow_open_qualified') },
          },
          {
            key: 'influencer_4',
            actor: 'team',
            stat: rewards,
            link: access.payouts ? { href: routes.referrals.payouts, label: t('flow_open_payouts') } : undefined,
          },
          {
            key: 'influencer_5',
            actor: 'team',
            link: access.payouts
              ? { href: `${routes.referrals.payouts}?status=approved`, label: t('flow_open_transfers') }
              : undefined,
          },
        ]
      : [
          { key: 'client_1', actor: 'client' },
          {
            key: 'client_2',
            actor: 'friend',
            fact: couponFact,
            stat: claims,
            link: { href: list(`&from=${data.from}&to=${data.to}`), label: t('flow_open_referrals') },
          },
          {
            key: 'client_3',
            actor: 'friend',
            fact: bookingFact,
            stat: qualified,
            link: { href: list('&status=qualified'), label: t('flow_open_qualified') },
          },
          {
            key: 'client_4',
            actor: 'system',
            fact:
              program?.referrer_reward_value != null
                ? t('fact_client_reward', { amount: formatMoney(program.referrer_reward_value, locale, data.currency) })
                : null,
            stat: rewards,
          },
        ];

  return (
    <Section title={t('flow_title')}>
      <div className="mb-4 flex flex-wrap gap-2">
        {(['influencer_client', 'client_client'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={selected === key}
            onClick={() => setSelected(key)}
            className={cn(
              'rounded-md border px-4 py-2 text-sm font-medium',
              selected === key
                ? 'border-[#143087] bg-[#143087] text-white'
                : 'border-gray-200 bg-white text-gray-700 hover:border-[#143087]/40'
            )}
          >
            {t(`program_${key}`)}
          </button>
        ))}
      </div>

      {isOff && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <PiWarningBold className="h-5 w-5 shrink-0" />
          <span>{t('flow_program_off')}</span>
          <Link href={routes.referrals.settings} className="font-medium underline">
            {t('settings_title')}
          </Link>
        </div>
      )}

      <ol>
        {steps.map((step, index) => (
          <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
            {index < steps.length - 1 && (
              <span aria-hidden className="absolute bottom-0 start-4 top-9 w-px bg-gray-200" />
            )}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#143087] text-sm font-semibold text-white">
              {formatNumber(index + 1, locale)}
            </span>
            <div className="grid min-w-0 flex-1 gap-3 md:grid-cols-[minmax(0,1fr)_11rem_9rem] md:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold text-gray-900">{t(`flow_${step.key}_title`)}</h4>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                    {t(`flow_actor_${step.actor}`)}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-6 text-gray-600">{t(`flow_${step.key}_body`)}</p>
                {step.fact && <p className="mt-1 text-xs font-medium text-[#143087]">{step.fact}</p>}
              </div>
              <div>
                {step.stat && (
                  <>
                    <div className="text-lg font-semibold text-gray-900">{step.stat.value}</div>
                    <div className="text-xs text-gray-500">{step.stat.label}</div>
                  </>
                )}
              </div>
              <div className="md:text-end">
                {step.link && (
                  <Link href={step.link.href} className={linkCls}>
                    {step.link.label}
                  </Link>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** "50 SAR" or "10%": what the friend gets. */
export function couponValue(program: ReferralProgram, locale: string): string | null {
  if (program.invitee_benefit_value == null) return null;
  return program.invitee_benefit_type === 'percent'
    ? `${formatNumber(program.invitee_benefit_value, locale)}%`
    : formatMoney(program.invitee_benefit_value, locale);
}

function couponText(program: ReferralProgram, locale: string, t: Translate): string | null {
  const value = couponValue(program, locale);
  if (value === null || program.invitee_benefit_days == null) return null;
  return t('fact_coupon', { value, days: formatNumber(program.invitee_benefit_days, locale) });
}

function bookingText(program: ReferralProgram, locale: string, t: Translate): string {
  return t('fact_booking', {
    amount: formatMoney(program.min_booking_amount ?? 0, locale),
    sessions: formatNumber(program.required_sessions, locale),
  });
}
