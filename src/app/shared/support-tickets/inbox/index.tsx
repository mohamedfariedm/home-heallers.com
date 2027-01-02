'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  PiCaretDownBold,
  PiDeviceMobileDuotone,
  PiEnvelopeSimpleBold,
  PiFunnelBold,
  PiGlobeDuotone,
  PiMagnifyingGlassBold,
  PiTrayDuotone,
  PiUserFocusDuotone,
  PiXBold,
} from 'react-icons/pi';
import cn from '@/utils/class-names';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import Spinner from '@/components/ui/spinner';
import Pagination from '@/components/ui/pagination';
import SelectBox from '@/components/ui/select';
import {
  supportTicketsKeys,
  useSupportChannel,
  useSupportTickets,
  useSupportTicketsStats,
} from '@/framework/support-tickets';
import { SUPPORT_INBOX_CHANNEL } from '@/lib/support-tickets/realtime';
import type { SupportTicketsStats } from '@/types/support-tickets';
import TicketRow from './ticket-row';
import {
  CONTEXT_ACTIONS,
  CONTEXT_ENTRY_POINTS,
  CONTEXT_FILTER_KEYS,
  CONTEXT_NAME_PATTERN,
  CONTEXT_SCREENS,
  contextLabel,
  type ContextKind,
} from '../context';

type TabKey =
  | 'open'
  | 'new'
  | 'in_progress'
  | 'resolved'
  | 'close_requested'
  | 'mine'
  | 'unassigned'
  | 'closed'
  | 'all';

const TABS: { key: TabKey; params: Record<string, string>; stat?: keyof SupportTicketsStats }[] = [
  { key: 'open', params: { status: 'open' }, stat: 'open' },
  { key: 'new', params: { status: 'open', stage: 'new' }, stat: 'new' },
  { key: 'in_progress', params: { status: 'open', stage: 'in_progress' }, stat: 'in_progress' },
  { key: 'resolved', params: { status: 'open', stage: 'resolved' }, stat: 'resolved' },
  { key: 'close_requested', params: { status: 'open', close_requested: '1' }, stat: 'close_requested' },
  { key: 'mine', params: { status: 'open', assigned: 'me' }, stat: 'mine' },
  { key: 'unassigned', params: { status: 'open', assigned: 'unassigned' }, stat: 'unassigned' },
  { key: 'closed', params: { status: 'closed' } },
  { key: 'all', params: { status: 'all' } },
];

const FILTER_KEYS = [
  'search',
  'unread',
  'has_client_messages',
  'from',
  'to',
  'sort',
  'client_id',
  'channel',
  'guest_id',
  ...CONTEXT_FILTER_KEYS,
];

/** Context filters set from links (doctor page, ticket side panel), shown as removable chips. */
const CONTEXT_ID_FILTERS = [
  ['doctor_id', 'st_ctx_filter_doctor'],
  ['category_id', 'st_ctx_filter_category'],
  ['service_id', 'st_ctx_filter_service'],
  ['package_id', 'st_ctx_filter_package'],
  ['reservation_id', 'st_ctx_filter_reservation'],
  ['city_id', 'st_ctx_filter_city'],
] as const;

const CONTEXT_SELECTS: { key: ContextKind; values: readonly string[]; all: string }[] = [
  { key: 'screen', values: CONTEXT_SCREENS, all: 'st_ctx_filter_screen_all' },
  { key: 'action', values: CONTEXT_ACTIONS, all: 'st_ctx_filter_action_all' },
  { key: 'entry_point', values: CONTEXT_ENTRY_POINTS, all: 'st_ctx_filter_entry_point_all' },
];

/** Drops values the API would reject (422), e.g. a hand-edited URL. */
function validFilterValue(key: string, value: string): boolean {
  if (key === 'screen' || key === 'action' || key === 'entry_point') return CONTEXT_NAME_PATTERN.test(value);
  if ((CONTEXT_FILTER_KEYS as readonly string[]).includes(key)) return /^[1-9]\d*$/.test(value);
  return true;
}
const DEFAULT_PER_PAGE = 20;

export default function SupportTicketsInbox() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const tabKey = (searchParams.get('tab') as TabKey) || 'open';
  const tab = TABS.find((x) => x.key === tabKey) ?? TABS[0];
  const page = Number(searchParams.get('page') || 1);
  const perPage = Number(searchParams.get('per_page') || DEFAULT_PER_PAGE);

  const setParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === '') next.delete(key);
        else next.set(key, value);
      });
      if (resetPage) next.delete('page');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const apiQuery = useMemo(() => {
    const params = new URLSearchParams(tab.params);
    FILTER_KEYS.forEach((key) => {
      const value = searchParams.get(key);
      if (value && validFilterValue(key, value)) params.set(key, value);
    });
    params.set('page', String(page));
    params.set('per_page', String(perPage));
    return params.toString();
  }, [tab, searchParams, page, perPage]);

  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { connected } = useSupportChannel(SUPPORT_INBOX_CHANNEL, (event) => {
    if (event !== 'support.inbox.updated') return;
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: supportTicketsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: supportTicketsKeys.stats() });
      queryClient.invalidateQueries({ queryKey: supportTicketsKeys.unread() });
    }, 400);
  });
  useEffect(
    () => () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    },
    []
  );

  const { data, isLoading, isFetching, error, refetch } = useSupportTickets(apiQuery, {
    poll: !connected,
  });
  const { data: stats } = useSupportTicketsStats({ poll: !connected });

  const [showMoreFilters, setShowMoreFilters] = useState<boolean | null>(null);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '');
  useEffect(() => {
    setSearchInput(searchParams.get('search') ?? '');
  }, [searchParams]);
  useEffect(() => {
    const current = searchParams.get('search') ?? '';
    if (searchInput.trim() === current) return;
    const timer = setTimeout(() => setParams({ search: searchInput.trim() || null }), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce on input only
  }, [searchInput]);

  const sortOptions = [
    { value: '-updated_at', name: t('st_sort_updated_desc') },
    { value: 'updated_at', name: t('st_sort_updated_asc') },
    { value: '-created_at', name: t('st_sort_created_desc') },
    { value: 'created_at', name: t('st_sort_created_asc') },
    { value: '-number', name: t('st_sort_number_desc') },
    { value: 'number', name: t('st_sort_number_asc') },
  ];
  const clientMessagesOptions = [
    { value: '', name: t('st_filter_all') },
    { value: '1', name: t('st_filter_with_client_messages') },
    { value: '0', name: t('st_filter_without_client_messages') },
  ];
  const channelOptions = [
    { value: '', name: t('st_filter_channel_all') },
    { value: 'website', name: t('st_channel_website') },
    { value: 'mobile', name: t('st_channel_mobile') },
  ];
  const currentChannel = searchParams.get('channel') ?? '';
  const guestId = searchParams.get('guest_id');
  const currentSort = searchParams.get('sort') || '-updated_at';
  const currentHasClient = searchParams.get('has_client_messages') ?? '';
  const clientId = searchParams.get('client_id');
  const unreadOnly = searchParams.get('unread') === '1';
  const hasFilters = FILTER_KEYS.some((key) => key !== 'sort' && searchParams.get(key));

  const tickets = data?.tickets ?? [];
  const meta = data?.meta;
  const status = (error as any)?.response?.status;

  const advancedKeys = ['screen', 'action', 'entry_point', 'has_client_messages', 'from', 'to'];
  const advancedCount = advancedKeys.filter((key) => searchParams.get(key)).length;
  const filtersOpen = showMoreFilters ?? advancedCount > 0;

  const chips: { key: string; label: string }[] = [];
  if (clientId) chips.push({ key: 'client_id', label: t('st_filter_client', { id: clientId }) });
  if (guestId) chips.push({ key: 'guest_id', label: t('st_filter_guest', { id: guestId }) });
  CONTEXT_ID_FILTERS.forEach(([key, label]) => {
    const id = searchParams.get(key);
    if (id) chips.push({ key, label: t(label, { id }) });
  });

  const channelCounts: Record<string, number | undefined> = {
    website: stats?.website_open,
    mobile: stats?.mobile_open,
  };

  const clearAll = () => {
    const next = new URLSearchParams(searchParams.toString());
    FILTER_KEYS.forEach((key) => next.delete(key));
    next.delete('page');
    next.delete('all_dates');
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      {/* Status tabs */}
      <div className="flex items-center border-b border-gray-200 px-2 sm:px-4">
        <nav className="-mb-px flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={t('st_status')}>
          {TABS.map((item) => {
            const count = item.stat ? stats?.[item.stat] : undefined;
            const active = item.key === tab.key;
            const alert = item.key === 'close_requested' && !!count && count > 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setParams({ tab: item.key === 'open' ? null : item.key })}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-2 border-b-2 px-3 py-3.5 text-sm font-medium transition-colors sm:px-4',
                  active
                    ? 'border-[#143087] text-[#143087]'
                    : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-800'
                )}
              >
                {t(`st_tab_${item.key}`)}
                {count !== undefined && (
                  <span
                    className={cn(
                      'min-w-[22px] rounded-full px-1.5 py-px text-center text-xs font-semibold tabular-nums',
                      active
                        ? 'bg-[#143087] text-white'
                        : alert
                          ? 'bg-red-100 text-red-700'
                          : 'bg-gray-100 text-gray-600'
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <span
          className={cn(
            'hidden shrink-0 items-center gap-1.5 whitespace-nowrap py-3.5 ps-4 sm:inline-flex text-xs font-medium',
            connected ? 'text-green-700' : 'text-gray-400'
          )}
          title={connected ? t('st_realtime_live') : t('st_realtime_polling')}
        >
          <span className="relative flex h-2 w-2">
            {connected && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
            )}
            <span
              className={cn('relative inline-flex h-2 w-2 rounded-full', connected ? 'bg-green-500' : 'bg-gray-300')}
            />
          </span>
          {connected ? t('st_realtime_live') : t('st_realtime_polling')}
        </span>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-gray-100 bg-gray-50/60 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Input
            className="min-w-[11rem] flex-1 lg:max-w-md"
            placeholder={t('st_search_placeholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            prefix={<PiMagnifyingGlassBold className="h-4 w-4 text-gray-400" />}
            clearable
            onClear={() => setSearchInput('')}
          />

          {/* Channel segmented control (doubles as open-per-channel stats) */}
          <div
            className="inline-flex h-10 items-center rounded-lg border border-gray-200 bg-white p-1"
            data-testid="channel-stats"
          >
            {channelOptions.map((opt) => {
              const active = currentChannel === opt.value;
              const count = opt.value ? channelCounts[opt.value] : undefined;
              const Icon =
                opt.value === 'website' ? PiGlobeDuotone : opt.value === 'mobile' ? PiDeviceMobileDuotone : null;
              return (
                <button
                  key={opt.value || 'all'}
                  type="button"
                  onClick={() => setParams({ channel: opt.value || null })}
                  className={cn(
                    'flex h-full items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors',
                    active ? 'bg-[#143087] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {opt.name}
                  {count !== undefined && (
                    <span
                      className={cn(
                        'rounded-full px-1.5 text-xs tabular-nums',
                        active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {stats?.guest_open !== undefined && (
            <span className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 text-sm text-orange-800">
              <PiUserFocusDuotone className="h-4 w-4" />
              {t('st_stat_guest_open')}
              <span className="font-semibold tabular-nums">{stats.guest_open}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setParams({ unread: unreadOnly ? null : '1' })}
            aria-pressed={unreadOnly}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors',
              unreadOnly
                ? 'border-[#143087] bg-[#143087]/5 text-[#143087]'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-100'
            )}
          >
            <PiEnvelopeSimpleBold className="h-4 w-4" />
            {t('st_filter_unread')}
          </button>

          <button
            type="button"
            onClick={() => setShowMoreFilters(!filtersOpen)}
            aria-expanded={filtersOpen}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors',
              filtersOpen
                ? 'border-gray-300 bg-white text-gray-900'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-100'
            )}
          >
            <PiFunnelBold className="h-4 w-4" />
            {t('st_more_filters')}
            {advancedCount > 0 && (
              <span className="rounded-full bg-[#143087] px-1.5 text-xs font-semibold text-white">
                {advancedCount}
              </span>
            )}
            <PiCaretDownBold className={cn('h-3.5 w-3.5 transition-transform', filtersOpen && 'rotate-180')} />
          </button>

          <div className="ms-auto">
            <SelectBox
              className="w-48"
              options={sortOptions}
              value={sortOptions.find((o) => o.value === currentSort)?.name}
              onChange={(opt: any) =>
                setParams({ sort: opt?.value === '-updated_at' ? null : opt?.value ?? null }, false)
              }
            />
          </div>
        </div>

        {filtersOpen && (
          <div className="grid gap-4 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
            {CONTEXT_SELECTS.map(({ key, values, all }) => {
              const current = searchParams.get(key) ?? '';
              const options = [
                { value: '', name: t(all) },
                ...values.map((value) => ({ value, name: contextLabel(t, key, value) ?? value })),
              ];
              // A value from a link that is not in the known list (new app screen).
              if (current && !values.includes(current)) {
                options.push({ value: current, name: contextLabel(t, key, current) ?? current });
              }
              return (
                <SelectBox
                  key={key}
                  label={t(`st_ctx_${key}`)}
                  labelClassName="text-xs font-medium text-gray-500"
                  options={options}
                  value={options.find((o) => o.value === current)?.name}
                  onChange={(opt: any) => setParams({ [key]: opt?.value || null })}
                />
              );
            })}
            <SelectBox
              label={t('st_filter_client_messages')}
              labelClassName="text-xs font-medium text-gray-500"
              options={clientMessagesOptions}
              value={clientMessagesOptions.find((o) => o.value === currentHasClient)?.name}
              onChange={(opt: any) => setParams({ has_client_messages: opt?.value ?? null })}
            />
            <div className="sm:col-span-2 xl:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-gray-500">{t('st_date_range')}</span>
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  className="flex-1"
                  aria-label={t('st_filter_from')}
                  value={searchParams.get('from') ?? ''}
                  onChange={(e) => setParams({ from: e.target.value || null })}
                />
                <span className="text-sm text-gray-400">{t('st_filter_to')}</span>
                <Input
                  type="date"
                  className="flex-1"
                  aria-label={t('st_filter_to')}
                  value={searchParams.get('to') ?? ''}
                  onChange={(e) => setParams({ to: e.target.value || null })}
                />
              </div>
            </div>
          </div>
        )}

        {(chips.length > 0 || hasFilters) && (
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#143087]/20 bg-[#143087]/5 py-1 pe-1.5 ps-3 text-sm text-[#143087]"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={() => setParams({ [chip.key]: null })}
                  aria-label="clear"
                  className="rounded-full p-0.5 hover:bg-[#143087]/10"
                >
                  <PiXBold className="h-3 w-3" />
                </button>
              </span>
            ))}
            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="text-sm font-medium text-gray-500 underline-offset-2 hover:text-gray-900 hover:underline"
              >
                {t('st_clear_filters')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* List */}
      <div className="relative">
        {isFetching && !isLoading && (
          <div className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-[#143087]" />
        )}

        {!isLoading && !error && tickets.length > 0 && (
          <div className="hidden border-b border-gray-100 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-gray-400 lg:grid lg:grid-cols-[minmax(0,1fr)_200px_150px] lg:gap-6">
            <span className="ps-[58px]">{t('st_col_conversation')}</span>
            <span>{t('st_assignee')}</span>
            <span className="text-end">{t('st_col_last_activity')}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex h-72 items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
            <Text className="text-base text-gray-700">
              {status === 403 ? t('st_no_permission') : t('st_load_error')}
            </Text>
            {status !== 403 && <Button onClick={() => refetch()}>{t('st_retry')}</Button>}
          </div>
        ) : tickets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
              <PiTrayDuotone className="h-7 w-7" />
            </span>
            <p className="text-base font-medium text-gray-600">{t('st_empty')}</p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="text-sm font-medium text-[#143087] hover:underline"
              >
                {t('st_clear_filters')}
              </button>
            )}
          </div>
        ) : (
          tickets.map((ticket) => <TicketRow key={ticket.id} ticket={ticket} />)
        )}
      </div>

      {meta && meta.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/60 px-5 py-3">
          <Text className="text-sm text-gray-500">{t('st_total', { total: meta.total })}</Text>
          <Pagination
            current={meta.current_page}
            pageSize={meta.per_page}
            total={meta.total}
            showSizeChanger={false}
            onChange={(p) => setParams({ page: p === 1 ? null : String(p) }, false)}
            variant="solid"
            color="primary"
          />
        </div>
      )}
    </div>
  );
}
