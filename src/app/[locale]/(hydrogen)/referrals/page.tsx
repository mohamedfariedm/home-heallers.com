'use client';

import { CalculationNote } from '@/app/shared/referrals/commission';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { PiShareNetworkDuotone, PiWarningBold } from 'react-icons/pi';
import { buildQuery, formatDate, formatMoney, personName } from '@/app/shared/referrals/format';
import { resolveReferralPermissions } from '@/app/shared/referrals/permissions';
import {
  Empty,
  LoadError,
  Loading,
  NoAccess,
  Pager,
  ReferralLink,
  StatusBadge,
  Table,
  Td,
  httpStatus,
  selectCls,
} from '@/app/shared/referrals/ui';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { usePermissions } from '@/context/PermissionsContext';
import { useReferrals } from '@/framework/referrals';

const PAGE_SIZE = 20;
const PROGRAMS = ['client_client', 'influencer_client'];
const STATUSES = ['registered', 'qualified', 'expired', 'cancelled'];
const REWARD_STATUSES = ['pending', 'approved', 'paid', 'cancelled', 'reversed'];
/** Filters that come only from links (influencer page, deal page...). */
const LINK_FILTERS = ['influencer_id', 'deal_id', 'referrer_id', 'invitee_id'] as const;

export default function ReferralsPage() {
  const { t, i18n } = useTranslation('referrals');
  const searchParams = useSearchParams();
  const { permissions } = usePermissions();
  const access = resolveReferralPermissions(permissions);
  const locale = i18n.language;

  const initial = (key: string) => searchParams.get(key) || '';
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(initial('status'));
  const [program, setProgram] = useState(initial('program_key'));
  const [rewardStatus, setRewardStatus] = useState(initial('reward_status'));
  const [source, setSource] = useState(initial('source'));
  const [codeInput, setCodeInput] = useState(initial('code'));
  const [code, setCode] = useState(initial('code'));
  const [flagged, setFlagged] = useState(initial('flagged') === '1');
  const [from, setFrom] = useState(initial('from'));
  const [to, setTo] = useState(initial('to'));
  const [linkFilters, setLinkFilters] = useState<Record<string, string>>(() =>
    Object.fromEntries(LINK_FILTERS.map((k) => [k, initial(k)]).filter(([, v]) => v))
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setCode(codeInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [codeInput]);

  const filters = {
    status,
    program_key: program,
    reward_status: rewardStatus,
    source,
    code,
    flagged: flagged ? '1' : '',
    from,
    to,
    ...linkFilters,
  };
  const hasFilters = Object.values(filters).some(Boolean);
  const query = buildQuery({ ...filters, page, per_page: PAGE_SIZE });
  const { data, isLoading, error, refetch } = useReferrals(query, access.view);

  if (!access.view || httpStatus(error) === 403) return <NoAccess />;

  const rows = data?.data ?? [];
  const change = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    setter(e.target.value);
    setPage(1);
  };
  const clearAll = () => {
    setStatus('');
    setProgram('');
    setRewardStatus('');
    setSource('');
    setCodeInput('');
    setCode('');
    setFlagged(false);
    setFrom('');
    setTo('');
    setLinkFilters({});
    setPage(1);
  };

  return (
    <AdminPageShell
      title={t('referrals_title')}
      description={t('referrals_description')}
      icon={<PiShareNetworkDuotone />}
      breadcrumb={[{ href: '/', name: t('home') }, { name: t('menu_group') }, { name: t('referrals_title') }]}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <select className={selectCls} value={status} onChange={change(setStatus)}>
            <option value="">{t('all_statuses')}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`referral_status_${s}`)}
              </option>
            ))}
          </select>
          <select className={selectCls} value={program} onChange={change(setProgram)}>
            <option value="">{t('all_programs')}</option>
            {PROGRAMS.map((p) => (
              <option key={p} value={p}>
                {t(`program_${p}`)}
              </option>
            ))}
          </select>
          <select className={selectCls} value={rewardStatus} onChange={change(setRewardStatus)}>
            <option value="">{t('all_reward_statuses')}</option>
            {REWARD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`reward_status_${s}`)}
              </option>
            ))}
          </select>
          <select className={selectCls} value={source} onChange={change(setSource)}>
            <option value="">{t('all_sources')}</option>
            <option value="link">{t('source_link')}</option>
            <option value="manual">{t('source_manual')}</option>
          </select>
          <div className="w-36">
            <Input
              placeholder={t('col_code')}
              dir="ltr"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
            />
          </div>
          <div className="w-40">
            <Input type="date" label={t('from')} value={from} onChange={change(setFrom)} />
          </div>
          <div className="w-40">
            <Input type="date" label={t('to')} value={to} onChange={change(setTo)} />
          </div>
          <Checkbox
            label={t('only_flagged')}
            checked={flagged}
            onChange={() => {
              setFlagged((v) => !v);
              setPage(1);
            }}
          />
          {hasFilters && (
            <Button variant="text" size="sm" onClick={clearAll}>
              {t('reset_filters')}
            </Button>
          )}
        </div>
        {Object.keys(linkFilters).length > 0 && (
          <div className="flex flex-wrap gap-2 text-xs">
            {Object.entries(linkFilters).map(([key, value]) => (
              <button
                key={key}
                type="button"
                className="rounded-full bg-blue-50 px-3 py-1 text-[#143087]"
                onClick={() => {
                  setLinkFilters((prev) => {
                    const next = { ...prev };
                    delete next[key];
                    return next;
                  });
                  setPage(1);
                }}
              >
                {t(`filter_${key}`)} #{value} ✕
              </button>
            ))}
          </div>
        )}

        {error ? (
          <LoadError onRetry={() => refetch()} />
        ) : isLoading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty message={hasFilters ? t('no_match') : t('referrals_empty')} />
        ) : (
          <Table
            minWidth={980}
            head={[
              t('col_id'),
              t('col_inviter'),
              t('col_code'),
              t('col_invitee'),
              t('col_status'),
              t('col_reward'),
              t('col_claimed'),
              t('col_qualified'),
            ]}
          >
            {rows.map((row) => (
              <tr key={row.id}>
                <Td>
                  <div className="flex items-center gap-1.5">
                    <ReferralLink id={row.id} />
                    {row.open_flags > 0 && (
                      <PiWarningBold className="h-4 w-4 text-amber-500" title={t('has_open_flags')} />
                    )}
                  </div>
                </Td>
                <Td>
                  {row.referrer ? (
                    <>
                      <div className="text-gray-900">{personName(row.referrer.name, locale) || `#${row.referrer.owner_id}`}</div>
                      <div className="text-xs text-gray-500">{t(`referrer_type_${row.referrer.type}`)}</div>
                    </>
                  ) : (
                    '—'
                  )}
                </Td>
                <Td className="font-mono text-xs">{row.referrer?.code || '—'}</Td>
                <Td>{personName(row.invitee.name, locale) || `#${row.invitee.id}`}</Td>
                <Td>
                  <StatusBadge kind="referral" value={row.status} />
                </Td>
                <Td>
                  {row.reward ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="whitespace-nowrap font-semibold">
                          {formatMoney(row.reward.amount, locale, row.reward.currency)}
                        </span>
                        <StatusBadge kind="reward" value={row.reward.status} />
                      </div>
                      <CalculationNote calculation={row.reward.calculation} />
                    </>
                  ) : (
                    '—'
                  )}
                </Td>
                <Td className="whitespace-nowrap text-xs">{formatDate(row.claimed_at, locale)}</Td>
                <Td className="whitespace-nowrap text-xs">{formatDate(row.qualified_at, locale)}</Td>
              </tr>
            ))}
          </Table>
        )}
        <Pager total={data?.total ?? 0} pageSize={PAGE_SIZE} page={page} onChange={setPage} />
      </div>
    </AdminPageShell>
  );
}
