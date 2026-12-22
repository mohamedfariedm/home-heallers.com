'use client';

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PiGearSixDuotone } from 'react-icons/pi';
import AuditLogTable from '@/app/shared/referrals/audit-log-table';
import { formatDate, localized } from '@/app/shared/referrals/format';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import ProgramForm from '@/app/shared/referrals/program-form';
import {
  FieldError,
  LoadError,
  Loading,
  NoAccess,
  ReasonField,
  Section,
  httpStatus,
  selectCls,
} from '@/app/shared/referrals/ui';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/context/PermissionsContext';
import {
  serverFieldErrors,
  useReferralSettings,
  useUpdateReferralSettings,
} from '@/framework/referrals';
import type { ReferralGlobalSettings, ReferralProgram } from '@/types/referrals';
import cn from '@/utils/class-names';

const NUMBER_KEYS = [
  'link_window_days',
  'claim_attempts_per_hour',
  'budget_alert_percent',
  'risk_claims_per_day',
] as const;

function GlobalSettingsForm({
  settings,
  canSave,
}: {
  settings: ReferralGlobalSettings;
  canSave: boolean;
}) {
  const { t, i18n } = useTranslation('referrals');
  const initial = useMemo(
    () => ({
      referral_enabled: settings.referral_enabled,
      ...Object.fromEntries(NUMBER_KEYS.map((k) => [k, String(settings[k])])),
    }) as Record<string, any>,
    [settings]
  );
  const [values, setValues] = useState<Record<string, any>>(initial);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useUpdateReferralSettings();

  React.useEffect(() => setValues(initial), [initial]);

  const payload: Record<string, unknown> = {};
  if (values.referral_enabled !== initial.referral_enabled) payload.referral_enabled = values.referral_enabled;
  NUMBER_KEYS.forEach((k) => {
    if (values[k] !== initial[k]) payload[k] = values[k] === '' ? null : Number(values[k]);
  });
  const dirty = Object.keys(payload).length > 0;
  const disabled = !canSave || save.isPending;

  const set = (key: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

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

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <Switch
          label={t('field_referral_enabled')}
          checked={Boolean(values.referral_enabled)}
          disabled={disabled}
          onChange={(e) => set('referral_enabled', e.target.checked)}
        />
        <p className="mt-1 text-xs text-gray-500">{t('referral_enabled_hint')}</p>
        <FieldError message={errors.referral_enabled} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {NUMBER_KEYS.map((key) => (
          <div key={key}>
            <Input
              type="number"
              min={1}
              label={t(`field_${key}`)}
              value={values[key]}
              disabled={disabled}
              onChange={(e) => set(key, e.target.value)}
            />
            <FieldError message={errors[key]} />
          </div>
        ))}
      </div>
      {canSave && (
        <>
          <ReasonField value={reason} onChange={setReason} error={errors.reason} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-gray-500">
              {t('last_updated')}: {formatDate(settings.updated_at, i18n.language)}
              {settings.updated_by ? ` · ${t('by_user', { id: settings.updated_by })}` : ''}
            </span>
            <Button type="submit" disabled={!dirty} isLoading={save.isPending}>
              {t('save')}
            </Button>
          </div>
        </>
      )}
    </form>
  );
}

function ProgramCard({ program, canSave }: { program: ReferralProgram; canSave: boolean }) {
  const { t, i18n } = useTranslation('referrals');
  const [open, setOpen] = useState(false);

  return (
    <div
      className={cn(
        'rounded-lg border bg-white p-4 shadow-sm',
        program.available ? 'border-gray-200' : 'border-dashed border-gray-200 opacity-70'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-gray-900">{localized(program.label, i18n.language)}</h4>
            {program.available ? (
              <Badge variant="flat" color={program.is_active ? 'success' : 'secondary'}>
                {program.is_active ? t('program_on') : t('program_off')}
              </Badge>
            ) : (
              <Badge variant="flat" color="secondary">
                {t('coming_later')}
              </Badge>
            )}
          </div>
          <p className="mt-0.5 font-mono text-xs text-gray-500">{program.key}</p>
        </div>
        {program.available && (
          <Button size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
            {open ? t('hide') : canSave ? t('edit') : t('view')}
          </Button>
        )}
      </div>
      {program.available && open && (
        <div className="mt-5 border-t border-gray-100 pt-5">
          <ProgramForm program={program} canSave={canSave} />
        </div>
      )}
    </div>
  );
}

export default function ReferralSettingsPage() {
  const { t } = useTranslation('referrals');
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const [tab, setTab] = useState<'settings' | 'history'>('settings');
  const [historyEntity, setHistoryEntity] = useState('referral_settings');
  const { data, isLoading, error, refetch } = useReferralSettings(access.viewSettings);

  if (!access.viewSettings || httpStatus(error) === 403) return <NoAccess />;

  const programs = data?.programs ?? [];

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
                {programs
                  .filter((p) => p.available)
                  .map((p) => (
                    <option key={p.key} value={`referral_program:${p.key}`}>
                      {t('entity_referral_program')}: {p.key}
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
            <Section title={t('global_settings')}>
              <GlobalSettingsForm settings={data.settings} canSave={access.settings} />
            </Section>
            <Section title={t('programs')}>
              <div className="space-y-3">
                {programs.map((program) => (
                  <ProgramCard key={program.key} program={program} canSave={access.settings} />
                ))}
              </div>
            </Section>
          </>
        )}
      </div>
    </AdminPageShell>
  );
}
