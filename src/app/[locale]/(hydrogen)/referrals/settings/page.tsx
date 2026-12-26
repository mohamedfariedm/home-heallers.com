'use client';

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PiGearSixDuotone } from 'react-icons/pi';
import AuditLogTable from '@/app/shared/referrals/audit-log-table';
import { formatMoney, localized } from '@/app/shared/referrals/format';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import { couponValue } from '@/app/shared/referrals/program-flow';
import ProgramForm from '@/app/shared/referrals/program-form';
import { NumberSetting, SaveBar, SettingGroup } from '@/app/shared/referrals/settings-layout';
import {
  FieldError,
  LoadError,
  Loading,
  NoAccess,
  httpStatus,
  selectCls,
} from '@/app/shared/referrals/ui';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/context/PermissionsContext';
import {
  serverFieldErrors,
  useReferralSettings,
  useUpdateReferralSettings,
} from '@/framework/referrals';
import type { ReferralGlobalSettings, ReferralProgram } from '@/types/referrals';
import cn from '@/utils/class-names';

const CODE_KEYS = ['link_window_days', 'claim_attempts_per_hour'] as const;
const PROTECTION_KEYS = ['risk_claims_per_day', 'budget_alert_percent'] as const;
const NUMBER_KEYS = [...CODE_KEYS, ...PROTECTION_KEYS];
type NumberKey = (typeof NUMBER_KEYS)[number];

const UNITS: Record<NumberKey, string> = {
  link_window_days: 'unit_days',
  claim_attempts_per_hour: 'unit_attempts',
  risk_claims_per_day: 'unit_invitations',
  budget_alert_percent: 'unit_percent',
};

/** The main switch. On its own so it is never lost among the numbers. */
function MainSwitch({ settings, canSave }: { settings: ReferralGlobalSettings; canSave: boolean }) {
  const { t } = useTranslation('referrals');
  const saved = settings.referral_enabled;
  const [enabled, setEnabled] = useState(saved);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useUpdateReferralSettings();

  React.useEffect(() => setEnabled(saved), [saved]);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (enabled === saved) return;
        save.mutate(
          { referral_enabled: enabled, reason: reason.trim() || null },
          {
            onSuccess: () => {
              setReason('');
              setErrors({});
            },
            onError: (err) => setErrors(serverFieldErrors(err)),
          }
        );
      }}
    >
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-4 rounded-lg border p-5 shadow-sm',
          saved ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'
        )}
      >
        <div>
          <div className="text-base font-semibold text-gray-900">
            {saved ? t('referral_is_on') : t('referral_is_off')}
          </div>
          <p className="mt-0.5 text-sm text-gray-600">{t('referral_enabled_hint')}</p>
          <FieldError message={errors.referral_enabled} />
        </div>
        <Switch
          label={t('field_referral_enabled')}
          checked={enabled}
          disabled={!canSave || save.isPending}
          onChange={(e) => setEnabled(e.target.checked)}
        />
      </div>
      {canSave && enabled !== saved && (
        <SaveBar
          dirty
          pending={save.isPending}
          reason={reason}
          onReason={setReason}
          reasonError={errors.reason}
          onReset={() => {
            setEnabled(saved);
            setReason('');
            setErrors({});
          }}
          updatedAt={null}
          updatedBy={null}
        />
      )}
    </form>
  );
}

function LimitsForm({ settings, canSave }: { settings: ReferralGlobalSettings; canSave: boolean }) {
  const { t } = useTranslation('referrals');
  const { link_window_days, claim_attempts_per_hour, risk_claims_per_day, budget_alert_percent } = settings;
  // Depends on the numbers only, so saving the main switch does not wipe what is typed here.
  const initial = useMemo<Record<NumberKey, string>>(
    () => ({
      link_window_days: String(link_window_days),
      claim_attempts_per_hour: String(claim_attempts_per_hour),
      risk_claims_per_day: String(risk_claims_per_day),
      budget_alert_percent: String(budget_alert_percent),
    }),
    [link_window_days, claim_attempts_per_hour, risk_claims_per_day, budget_alert_percent]
  );
  const [values, setValues] = useState(initial);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useUpdateReferralSettings();

  React.useEffect(() => setValues(initial), [initial]);

  const payload: Record<string, unknown> = {};
  NUMBER_KEYS.forEach((k) => {
    if (values[k] !== initial[k]) payload[k] = values[k] === '' ? null : Number(values[k]);
  });
  const dirty = Object.keys(payload).length > 0;

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!dirty) return;
    save.mutate(
      { ...payload, reason: reason.trim() || null },
      {
        onSuccess: () => {
          setReason('');
          setErrors({});
        },
        onError: (err) => setErrors(serverFieldErrors(err)),
      }
    );
  };

  const row = (key: NumberKey) => (
    <NumberSetting
      key={key}
      label={t(`field_${key}`)}
      hint={t(`field_${key}_hint`)}
      unit={t(UNITS[key])}
      error={errors[key]}
      min={1}
      value={values[key]}
      disabled={!canSave || save.isPending}
      onChange={(value) => {
        setValues((prev) => ({ ...prev, [key]: value }));
        setErrors((prev) => ({ ...prev, [key]: '' }));
      }}
    />
  );

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <SettingGroup title={t('limits_code')}>{CODE_KEYS.map(row)}</SettingGroup>
        <SettingGroup title={t('limits_protection')}>{PROTECTION_KEYS.map(row)}</SettingGroup>
      </div>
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
          updatedAt={settings.updated_at}
          updatedBy={settings.updated_by_user}
        />
      )}
    </form>
  );
}

function ProgramCard({ program, canSave }: { program: ReferralProgram; canSave: boolean }) {
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const [open, setOpen] = useState(false);
  const coupon = couponValue(program, locale);
  const facts = [
    coupon && t('program_fact_friend', { value: coupon }),
    program.referrer_type === 'influencer'
      ? t('program_fact_influencer')
      : program.referrer_reward_value != null &&
        t('program_fact_inviter', { value: formatMoney(program.referrer_reward_value, locale) }),
    program.min_booking_amount != null &&
      t('program_fact_booking', { value: formatMoney(program.min_booking_amount, locale) }),
  ].filter(Boolean) as string[];

  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-gray-900">{localized(program.label, locale)}</h3>
            <Badge variant="flat" color={program.is_active ? 'success' : 'secondary'}>
              {program.is_active ? t('program_on') : t('program_off')}
            </Badge>
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-600">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
        <Button size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? t('hide') : canSave ? t('edit') : t('view')}
        </Button>
      </div>
      {open && (
        <div className="rounded-b-lg border-t border-gray-100 bg-gray-50/60 p-5">
          <ProgramForm program={program} canSave={canSave} />
        </div>
      )}
    </div>
  );
}

function Heading({ title, description }: { title: string; description?: string }) {
  return (
    <div>
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
    </div>
  );
}

export default function ReferralSettingsPage() {
  const { t, i18n } = useTranslation('referrals');
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const [tab, setTab] = useState<'settings' | 'history'>('settings');
  const [historyEntity, setHistoryEntity] = useState('referral_settings');
  const { data, isLoading, error, refetch } = useReferralSettings(access.viewSettings);

  if (!access.viewSettings || httpStatus(error) === 403) return <NoAccess />;

  const programs = data?.programs ?? [];
  const available = programs.filter((p) => p.available);
  const upcoming = programs.filter((p) => !p.available);

  return (
    <AdminPageShell
      title={t('settings_title')}
      description={t('settings_description')}
      icon={<PiGearSixDuotone />}
      breadcrumb={[{ href: '/', name: t('home') }, { name: t('menu_group') }, { name: t('settings_title') }]}
    >
      <div className="space-y-5">
        <div className="flex gap-2 border-b border-gray-200">
          {(['settings', 'history'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                '-mb-px border-b-2 px-4 py-2 text-sm font-medium',
                tab === key ? 'border-[#143087] text-[#143087]' : 'border-transparent text-gray-500'
              )}
            >
              {t(`tab_${key}`)}
            </button>
          ))}
        </div>

        {tab === 'history' ? (
          access.view ? (
            <div className="space-y-3">
              <select
                className={selectCls}
                value={historyEntity}
                onChange={(e) => setHistoryEntity(e.target.value)}
              >
                <option value="referral_settings">{t('entity_referral_settings')}</option>
                {available.map((p) => (
                    <option key={p.key} value={`referral_program:${p.key}`}>
                      {localized(p.label, i18n.language)}
                    </option>
                  ))}
              </select>
              <AuditLogTable
                showEntity={false}
                filters={
                  historyEntity.startsWith('referral_program:')
                    ? { entity_type: 'referral_program', entity_id: historyEntity.split(':')[1] }
                    : { entity_type: 'referral_settings' }
                }
              />
            </div>
          ) : (
            <NoAccess />
          )
        ) : error ? (
          <LoadError onRetry={() => refetch()} />
        ) : isLoading || !data ? (
          <Loading />
        ) : (
          <>
            <MainSwitch settings={data.settings} canSave={access.settings} />

            <div className="space-y-3 pt-3">
              <Heading title={t('programs')} description={t('program_new_invitations_only')} />
              {available.map((program) => (
                <ProgramCard key={program.key} program={program} canSave={access.settings} />
              ))}
              {upcoming.length > 0 && (
                <p className="text-xs text-gray-500">
                  {t('coming_later')}: {upcoming.map((p) => localized(p.label, i18n.language)).join(' · ')}
                </p>
              )}
            </div>

            <div className="space-y-3 pt-3">
              <Heading title={t('limits_title')} description={t('limits_description')} />
              <LimitsForm settings={data.settings} canSave={access.settings} />
            </div>
          </>
        )}
      </div>
    </AdminPageShell>
  );
}
