'use client';

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PiClockCounterClockwiseDuotone } from 'react-icons/pi';
import AuditLogTable from '@/app/shared/referrals/audit-log-table';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import { NoAccess, selectCls } from '@/app/shared/referrals/ui';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePermissions } from '@/context/PermissionsContext';

const ENTITY_TYPES = [
  'referral_settings',
  'referral_program',
  'influencer',
  'influencer_deal',
  'referral',
  'referral_reward',
  'referral_payout',
  'referrer',
];

export default function ReferralAuditLogsPage() {
  const { t } = useTranslation('referrals');
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const [entityType, setEntityType] = useState('');
  const [entityIdInput, setEntityIdInput] = useState('');
  const [actionInput, setActionInput] = useState('');
  const [fieldInput, setFieldInput] = useState('');
  const [typed, setTyped] = useState({ entity_id: '', action: '', field: '' });
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    const timer = setTimeout(
      () => setTyped({ entity_id: entityIdInput.trim(), action: actionInput.trim(), field: fieldInput.trim() }),
      400
    );
    return () => clearTimeout(timer);
  }, [entityIdInput, actionInput, fieldInput]);

  if (!access.view) return <NoAccess />;

  const filters: Record<string, string | undefined> = {
    entity_type: entityType || undefined,
    entity_id: typed.entity_id || undefined,
    action: typed.action || undefined,
    field: typed.field || undefined,
    from: from || undefined,
    to: to || undefined,
  };
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <AdminPageShell
      title={t('audit_title')}
      description={t('audit_description')}
      icon={<PiClockCounterClockwiseDuotone />}
      breadcrumb={[{ href: '/', name: t('home') }, { name: t('menu_group') }, { name: t('audit_title') }]}
      maxWidth="full"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <select className={selectCls} value={entityType} onChange={(e) => setEntityType(e.target.value)}>
            <option value="">{t('all_entities')}</option>
            {ENTITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`entity_${type}`)}
              </option>
            ))}
          </select>
          <div className="w-32">
            <Input placeholder={t('audit_col_entity_id')} value={entityIdInput} onChange={(e) => setEntityIdInput(e.target.value)} />
          </div>
          <div className="w-44">
            <Input placeholder={t('audit_col_action')} dir="ltr" value={actionInput} onChange={(e) => setActionInput(e.target.value)} />
          </div>
          <div className="w-40">
            <Input placeholder={t('audit_col_field')} dir="ltr" value={fieldInput} onChange={(e) => setFieldInput(e.target.value)} />
          </div>
          <div className="w-40">
            <Input type="date" label={t('from')} value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="w-40">
            <Input type="date" label={t('to')} value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          {hasFilters && (
            <Button
              variant="text"
              size="sm"
              onClick={() => {
                setEntityType('');
                setEntityIdInput('');
                setActionInput('');
                setFieldInput('');
                setFrom('');
                setTo('');
              }}
            >
              {t('reset_filters')}
            </Button>
          )}
        </div>
        <AuditLogTable filters={filters} />
      </div>
    </AdminPageShell>
  );
}
