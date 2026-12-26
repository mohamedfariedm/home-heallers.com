'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  PiCalendarCheckBold,
  PiUsersBold,
  PiUserCircleBold,
  PiFileTextBold,
  PiArrowUpRightBold,
  PiReceiptBold,
  PiClockBold,
  PiRepeatBold,
  PiListChecksBold,
  PiChartLineUpBold,
  PiPaletteBold,
} from 'react-icons/pi';
import cn from '@/utils/class-names';
import type { RateColorRange, RateColorsByMetric } from '@/types/settings';
import RateColorsModal from './rate-colors-modal';
import {
  formatRatePercent,
  getPerformanceColors,
  getPerformanceLabel,
  getRatePerformance,
  type RateMetricKey,
} from './metric-thresholds';
import type { ConversionRateItem } from './conversion-rate-chart';
import type { StatisticsFilters } from './filters';
import { CardFormulaPopup, type CardFormula } from '@/app/shared/kpis/card-formula';
import { STAT_CARD_FORMULAS } from './stat-card-formulas';
import { buildStatCardTargets, type StatCardTarget } from './stat-card-links';

interface AggregateData {
  customer_support?: {
    by_type: Array<{ type: string; label: string; count: number }>;
    total: number;
  };
  reservations?: {
    by_status: Array<{ status: number | string; label: string; count: number }>;
    total: number;
  };
  invoices?: {
    by_status: Array<{ status: string; count: number }>;
    total: number;
  };
  doctors?: {
    total: number;
    /** Active now, each doctor once. */
    active_total?: number;
  };
  clients?: {
    /** Registered in the selected range. */
    total: number;
    all_total?: number;
  };
  total_revenue?: number;
  sessions_statistics?: {
    total_sessions: number;
    total_reservations: number;
  };
  reservation_rate?: {
    successful_count: number;
    total_count: number;
    rate: number;
  };
  package_conversion_rate?: {
    repeat_clients: number;
    clients_with_reservation: number;
    rate: number;
  };
  conversion_rate?: ConversionRateItem[];
  leads?: {
    total_leads: number;
    qualified_leads: number;
    lead_quality_rate: number;
  };
  inbound_leads?: {
    total_leads: number;
    qualified_leads: number;
    lead_quality_rate: number;
  };
  outbound_leads?: {
    total_leads: number;
    qualified_leads: number;
    lead_quality_rate: number;
  };
}

export type StatisticsSection = 'market' | 'finance' | 'operations';

interface StatCardsProps {
  data: AggregateData | null;
  /** Home filters, carried to the list each card opens. */
  filters?: StatisticsFilters;
  className?: string;
  section?: StatisticsSection;
  hasPermission?: (permission: string) => boolean;
  rateColors?: RateColorsByMetric;
  onSaveRateColors?: (rateColors: RateColorsByMetric, onSuccess?: () => void) => void;
  isSavingRateColors?: boolean;
}

const SECTION_RATE_TITLES: Record<StatisticsSection, string[]> = {
  market: [
    'Conversion Rate',
    'Lead Quality Rate',
    'Inbound Quality Rate',
    'Outbound Quality Rate',
  ],
  finance: [],
  operations: ['Reservation Rate', 'Repeat Clients'],
};

const SECTION_STATIC_TITLES: Record<StatisticsSection, string[]> = {
  market: [
    'Support Tickets',
    'Total Leads',
    'Inbound Leads',
    'Outbound Leads',
    'Qualified Leads',
    'Inbound Qualified',
    'Outbound Qualified',
  ],
  finance: ['Total Invoices', 'Total Revenue'],
  operations: [
    'Total Reservations',
    'Support Tickets',
    'Active Doctors',
    'New Clients',
    'Total Sessions',
  ],
};

function computeOverallConversionRate(
  items: ConversionRateItem[] | undefined,
  fallbackSupport: number,
  fallbackReservations: number
): number {
  if (items && items.length > 0) {
    const support = items.reduce((sum, i) => sum + i.customer_support_count, 0);
    const converted = items.reduce(
      (sum, i) => sum + (i.converted_leads_count ?? i.reservations_count),
      0
    );
    if (support > 0) return converted / support;
  }
  if (fallbackSupport > 0) return fallbackReservations / fallbackSupport;
  return 0;
}

const DEFAULT_COLOR = '#22c55e';

function isHexColor(value: string) {
  return /^#([0-9A-Fa-f]{6})$/.test(value);
}

function withHexAlpha(hexColor: string, alphaHex: string) {
  if (!isHexColor(hexColor)) return DEFAULT_COLOR;
  return `${hexColor}${alphaHex}`;
}

function getMatchedRateRange(rate: number, ranges?: RateColorRange[]) {
  if (!ranges || ranges.length === 0) return null;
  const percent = rate * 100;
  const sorted = [...ranges].sort((a, b) => a.from - b.from);
  return sorted.find((range) => percent >= range.from && percent <= range.to) ?? null;
}

/**
 * Card frame: the card opens its list (or the popup when the number spans several
 * lists), with the formula button kept outside the clickable area.
 */
function StatCardShell({
  title,
  value,
  formula,
  target,
  action,
  children,
}: {
  title: string;
  value: string;
  formula?: CardFormula;
  target?: StatCardTarget;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isFormulaOpen, setIsFormulaOpen] = useState(false);
  const href = target?.href;
  const open = href
    ? () => router.push(href)
    : target?.links?.length
      ? () => setIsFormulaOpen(true)
      : undefined;

  return (
    <div className="relative h-full">
      <div
        role={open ? 'button' : undefined}
        tabIndex={open ? 0 : undefined}
        onClick={open}
        onKeyDown={
          open
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  open();
                }
              }
            : undefined
        }
        className={cn(
          'group relative flex h-full min-h-[158px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 pb-12 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#143087]/40 hover:shadow-md dark:border-gray-700 dark:bg-gray-800 dark:hover:border-blue-700/50',
          open && 'cursor-pointer'
        )}
      >
        {children}
      </div>
      <div className="absolute bottom-3 end-4 z-20 flex items-center gap-1.5">
        {action}
        {formula ? (
          <CardFormulaPopup
            title={title}
            value={value}
            formula={formula}
            links={target?.links}
            isOpen={isFormulaOpen}
            onOpenChange={setIsFormulaOpen}
          />
        ) : null}
      </div>
    </div>
  );
}

export default function StatCards({
  data,
  filters,
  className,
  section,
  hasPermission,
  rateColors,
  onSaveRateColors,
  isSavingRateColors,
}: StatCardsProps) {
  const { t } = useTranslation('statistics');
  const [editingMetric, setEditingMetric] = useState<RateMetricKey | null>(null);

  if (!data) return null;

  const canEditRateColors =
    Boolean(onSaveRateColors) && (hasPermission ? hasPermission('settings') : true);

  const overallConversionRate = computeOverallConversionRate(
    data.conversion_rate,
    data.customer_support?.total ?? 0,
    data.reservations?.total ?? 0
  );

  const rateCards: Array<{
    permission: string;
    title: string;
    titleKey: string;
    value: string;
    subtitle?: string;
    icon: typeof PiArrowUpRightBold;
    metric: RateMetricKey;
    rate: number;
    show: boolean;
  }> = [
    {
      permission: 'dashboard.reservation_rate',
      title: 'Reservation Rate',
      titleKey: 'stats_reservation_rate',
      value: data.reservation_rate
        ? formatRatePercent(data.reservation_rate.rate)
        : '0%',
      subtitle: data.reservation_rate
        ? t('stats_subtitle_confirmed', {
            success: data.reservation_rate.successful_count.toLocaleString(),
            total: data.reservation_rate.total_count.toLocaleString(),
            defaultValue: '{{success}} / {{total}} confirmed',
          })
        : undefined,
      icon: PiCalendarCheckBold,
      metric: 'reservation_rate',
      rate: data.reservation_rate?.rate ?? 0,
      show: Boolean(data.reservation_rate),
    },
    {
      permission: 'dashboard.conversion_rate',
      title: 'Conversion Rate',
      titleKey: 'stats_conversion_rate',
      value: formatRatePercent(overallConversionRate),
      subtitle: data.conversion_rate?.length
        ? t('stats_subtitle_campaigns', {
            count: data.conversion_rate.length,
            defaultValue: '{{count}} campaigns',
          })
        : data.customer_support?.total
          ? t('stats_subtitle_tickets', {
              reservations: (data.reservations?.total ?? 0).toLocaleString(),
              tickets: data.customer_support.total.toLocaleString(),
              defaultValue: '{{reservations}} / {{tickets}} tickets',
            })
          : undefined,
      icon: PiArrowUpRightBold,
      metric: 'conversion_rate',
      rate: overallConversionRate,
      show:
        Boolean(data.conversion_rate?.length) ||
        Boolean(data.customer_support?.total && data.reservations?.total),
    },
    {
      permission: 'dashboard.package_conversion_rate',
      title: 'Repeat Clients',
      titleKey: 'stats_package_conversion',
      value: data.package_conversion_rate
        ? formatRatePercent(data.package_conversion_rate.rate)
        : '0%',
      subtitle: data.package_conversion_rate
        ? t('stats_subtitle_repeat', {
            repeat: data.package_conversion_rate.repeat_clients.toLocaleString(),
            total: data.package_conversion_rate.clients_with_reservation.toLocaleString(),
            defaultValue: '{{repeat}} / {{total}} repeat clients',
          })
        : undefined,
      icon: PiRepeatBold,
      metric: 'package_conversion',
      rate: data.package_conversion_rate?.rate ?? 0,
      show: Boolean(data.package_conversion_rate),
    },
    {
      permission: 'dashboard.lead_quality_rate',
      title: 'Lead Quality Rate',
      titleKey: 'stats_lead_quality_rate',
      value: `${Number(data.leads?.lead_quality_rate ?? 0).toFixed(2)}%`,
      subtitle: data.leads
        ? t('stats_subtitle_qualified', {
            qualified: data.leads.qualified_leads.toLocaleString(),
            total: data.leads.total_leads.toLocaleString(),
            defaultValue: '{{qualified}} / {{total}} qualified',
          })
        : undefined,
      icon: PiChartLineUpBold,
      metric: 'lead_quality',
      rate: (data.leads?.lead_quality_rate ?? 0) / 100,
      show: Boolean(data.leads),
    },
    {
      permission: 'dashboard.lead_quality_rate',
      title: 'Inbound Quality Rate',
      titleKey: 'stats_inbound_quality_rate',
      value: `${Number(data.inbound_leads?.lead_quality_rate ?? 0).toFixed(2)}%`,
      subtitle: data.inbound_leads
        ? t('stats_subtitle_qualified', {
            qualified: data.inbound_leads.qualified_leads.toLocaleString(),
            total: data.inbound_leads.total_leads.toLocaleString(),
            defaultValue: '{{qualified}} / {{total}} qualified',
          })
        : undefined,
      icon: PiChartLineUpBold,
      metric: 'lead_quality',
      rate: (data.inbound_leads?.lead_quality_rate ?? 0) / 100,
      show: Boolean(data.inbound_leads),
    },
    {
      permission: 'dashboard.lead_quality_rate',
      title: 'Outbound Quality Rate',
      titleKey: 'stats_outbound_quality_rate',
      value: `${Number(data.outbound_leads?.lead_quality_rate ?? 0).toFixed(2)}%`,
      subtitle: data.outbound_leads
        ? t('stats_subtitle_qualified', {
            qualified: data.outbound_leads.qualified_leads.toLocaleString(),
            total: data.outbound_leads.total_leads.toLocaleString(),
            defaultValue: '{{qualified}} / {{total}} qualified',
          })
        : undefined,
      icon: PiChartLineUpBold,
      metric: 'lead_quality',
      rate: (data.outbound_leads?.lead_quality_rate ?? 0) / 100,
      show: Boolean(data.outbound_leads),
    },
  ];

  const staticCards = [
    {
      permission: 'dashboard.total_reservations',
      title: 'Total Reservations',
      titleKey: 'stats_total_reservations',
      value: String(data.reservations?.total || 0),
      icon: PiCalendarCheckBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#143087]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: true,
    },
    {
      permission: 'dashboard.support_tickets',
      title: 'Support Tickets',
      titleKey: 'stats_support_tickets',
      value: String(data.customer_support?.total || 0),
      icon: PiFileTextBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#39519B]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: true,
    },
    {
      permission: 'dashboard.total_leads',
      title: 'Total Leads',
      titleKey: 'stats_total_leads',
      value: String(data.leads?.total_leads ?? 0),
      icon: PiUsersBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#143087]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: Boolean(data.leads),
    },
    {
      permission: 'dashboard.total_leads',
      title: 'Inbound Leads',
      titleKey: 'stats_inbound_leads',
      value: String(data.inbound_leads?.total_leads ?? 0),
      icon: PiUsersBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#39519B]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: Boolean(data.inbound_leads),
    },
    {
      permission: 'dashboard.total_leads',
      title: 'Outbound Leads',
      titleKey: 'stats_outbound_leads',
      value: String(data.outbound_leads?.total_leads ?? 0),
      icon: PiUsersBold,
      bgColor: 'bg-cyan-50',
      textColor: 'text-cyan-700',
      darkBgColor: 'dark:bg-cyan-900/20',
      darkTextColor: 'dark:text-cyan-400',
      blurColor: 'bg-cyan-50/50',
      darkBlurColor: 'dark:bg-cyan-900/10',
      show: Boolean(data.outbound_leads),
    },
    {
      permission: 'dashboard.qualified_leads',
      title: 'Qualified Leads',
      titleKey: 'stats_qualified_leads',
      value: String(data.leads?.qualified_leads ?? 0),
      icon: PiListChecksBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#143087]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: Boolean(data.leads),
    },
    {
      permission: 'dashboard.qualified_leads',
      title: 'Inbound Qualified',
      titleKey: 'stats_inbound_qualified',
      value: String(data.inbound_leads?.qualified_leads ?? 0),
      icon: PiListChecksBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#39519B]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: Boolean(data.inbound_leads),
    },
    {
      permission: 'dashboard.qualified_leads',
      title: 'Outbound Qualified',
      titleKey: 'stats_outbound_qualified',
      value: String(data.outbound_leads?.qualified_leads ?? 0),
      icon: PiListChecksBold,
      bgColor: 'bg-cyan-50',
      textColor: 'text-cyan-700',
      darkBgColor: 'dark:bg-cyan-900/20',
      darkTextColor: 'dark:text-cyan-400',
      blurColor: 'bg-cyan-50/50',
      darkBlurColor: 'dark:bg-cyan-900/10',
      show: Boolean(data.outbound_leads),
    },
    {
      permission: 'dashboard.total_invoices',
      title: 'Total Invoices',
      titleKey: 'stats_total_invoices',
      value: String(data.invoices?.total || 0),
      icon: PiReceiptBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#143087]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: true,
    },
    {
      permission: 'dashboard.total_revenue',
      title: 'Total Revenue',
      titleKey: 'stats_total_revenue',
      value: data.total_revenue?.toLocaleString() || '0',
      icon: PiReceiptBold,
      bgColor: 'bg-emerald-50',
      textColor: 'text-emerald-600',
      darkBgColor: 'dark:bg-emerald-900/20',
      darkTextColor: 'dark:text-emerald-400',
      blurColor: 'bg-emerald-50/50',
      darkBlurColor: 'dark:bg-emerald-900/10',
      show: true,
    },
    {
      permission: 'dashboard.active_doctors',
      title: 'Active Doctors',
      titleKey: 'stats_active_doctors',
      value: String(data.doctors?.active_total ?? data.doctors?.total ?? 0),
      icon: PiUserCircleBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#39519B]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: true,
    },
    {
      permission: 'dashboard.total_clients',
      title: 'New Clients',
      titleKey: 'stats_total_clients',
      value: String(data.clients?.total || 0),
      subtitle:
        data.clients?.all_total !== undefined
          ? t('stats_subtitle_all_clients', {
              total: data.clients.all_total.toLocaleString(),
              defaultValue: '{{total}} registered in total',
            })
          : undefined,
      icon: PiUsersBold,
      bgColor: 'bg-blue-50',
      textColor: 'text-[#143087]',
      darkBgColor: 'dark:bg-blue-900/20',
      darkTextColor: 'dark:text-blue-400',
      blurColor: 'bg-blue-50/50',
      darkBlurColor: 'dark:bg-blue-900/10',
      show: true,
    },
    {
      permission: 'dashboard.total_sessions',
      title: 'Total Sessions',
      titleKey: 'stats_total_sessions',
      value: String(data.sessions_statistics?.total_sessions || 0),
      icon: PiClockBold,
      bgColor: 'bg-cyan-50',
      textColor: 'text-cyan-700',
      darkBgColor: 'dark:bg-cyan-900/20',
      darkTextColor: 'dark:text-cyan-400',
      blurColor: 'bg-cyan-50/50',
      darkBlurColor: 'dark:bg-cyan-900/10',
      show: true,
    },
  ];

  const targets = buildStatCardTargets(filters ?? {});

  const visibleRateCards = rateCards.filter(
    (card) =>
      card.show &&
      (hasPermission ? hasPermission(card.permission) : true) &&
      (!section || SECTION_RATE_TITLES[section].includes(card.title))
  );

  const visibleStaticCards = staticCards.filter(
    (card) =>
      card.show &&
      (hasPermission ? hasPermission(card.permission) : true) &&
      (!section || SECTION_STATIC_TITLES[section].includes(card.title))
  );

  if (visibleRateCards.length === 0 && visibleStaticCards.length === 0) {
    return null;
  }

  return (
    <>
    <div
      className={cn(
        'grid grid-cols-1 gap-4 pb-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
        className
      )}
    >
      {visibleRateCards.map((card) => {
        const status = getRatePerformance(card.rate, card.metric);
        const colors = getPerformanceColors(status);
        const matchedRange = getMatchedRateRange(card.rate, rateColors?.[card.metric]);
        const customColor = matchedRange?.color && isHexColor(matchedRange.color) ? matchedRange.color : null;
        const customLabel = matchedRange?.label?.trim();

        return (
          <StatCardShell
            key={card.title}
            title={t(card.titleKey, card.title)}
            value={card.value}
            formula={STAT_CARD_FORMULAS[card.title]}
            target={targets[card.title]}
            action={
              canEditRateColors ? (
                <button
                  type="button"
                  title={t('stats_edit_rate_colors', 'Edit rate colors')}
                  aria-label={t('stats_edit_rate_colors', 'Edit rate colors')}
                  onClick={() => setEditingMetric(card.metric)}
                  className="rounded-md border border-gray-200 bg-white p-1 text-gray-500 transition-colors hover:border-[#143087]/40 hover:text-[#143087] dark:border-gray-600 dark:bg-gray-800 dark:text-gray-400"
                >
                  <PiPaletteBold className="h-3.5 w-3.5" />
                </button>
              ) : undefined
            }
          >
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                  customColor ? '' : colors.bgColor,
                  customColor ? '' : colors.textColor,
                  customColor ? '' : colors.darkBgColor,
                  customColor ? '' : colors.darkTextColor
                )}
                style={
                  customColor
                    ? {
                        backgroundColor: withHexAlpha(customColor, '1A'),
                        color: customColor,
                      }
                    : undefined
                }
              >
                <card.icon className="h-5 w-5" />
              </div>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium',
                  customColor ? '' : colors.badgeClass
                )}
                style={
                  customColor
                    ? {
                        color: customColor,
                        backgroundColor: withHexAlpha(customColor, '26'),
                      }
                    : undefined
                }
              >
                {customLabel || t(`stats_perf_${status}`, getPerformanceLabel(status))}
              </span>
            </div>

            <div className="relative z-10 mt-4 flex min-h-0 flex-1 flex-col">
              <p className="line-clamp-2 text-sm font-medium leading-5 text-gray-500 dark:text-gray-400">
                {t(card.titleKey, card.title)}
              </p>
              <p
                className={cn(
                  'mt-1.5 text-2xl font-semibold tracking-tight xl:text-3xl',
                  customColor ? '' : colors.textColor,
                  customColor ? '' : colors.darkTextColor
                )}
                style={customColor ? { color: customColor } : undefined}
              >
                {card.value}
              </p>
              <p className="mt-auto line-clamp-2 min-h-[2rem] pt-2 text-xs leading-4 text-gray-500 dark:text-gray-400">
                {card.subtitle || '\u00A0'}
              </p>
            </div>

            <div
              className={cn(
                'pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-40 blur-3xl transition-opacity duration-200 group-hover:opacity-55',
                customColor ? '' : colors.blurColor,
                customColor ? '' : colors.darkBlurColor
              )}
              style={
                customColor
                  ? {
                      backgroundColor: withHexAlpha(customColor, '22'),
                    }
                  : undefined
              }
            />
          </StatCardShell>
        );
      })}

      {visibleStaticCards.map((card) => (
        <StatCardShell
          key={card.title}
          title={t(card.titleKey, card.title)}
          value={card.value}
          formula={STAT_CARD_FORMULAS[card.title]}
          target={targets[card.title]}
        >
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                card.bgColor,
                card.textColor,
                card.darkBgColor,
                card.darkTextColor
              )}
            >
              <card.icon className="h-5 w-5" />
            </div>
          </div>

          <div className="relative z-10 mt-4 flex min-h-0 flex-1 flex-col">
            <p className="line-clamp-2 text-sm font-medium leading-5 text-gray-500 dark:text-gray-400">
              {t(card.titleKey, card.title)}
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-gray-900 dark:text-white xl:text-3xl">
              {card.value}
            </p>
            <p className="mt-auto min-h-[2rem] pt-2 text-xs leading-4 text-gray-500 dark:text-gray-400">
              {('subtitle' in card && card.subtitle) || '\u00A0'}
            </p>
          </div>

          <div
            className={cn(
              'pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-40 blur-3xl transition-opacity duration-200 group-hover:opacity-55',
              card.blurColor,
              card.darkBlurColor
            )}
          />
        </StatCardShell>
      ))}
    </div>

    <RateColorsModal
      isOpen={Boolean(editingMetric)}
      onClose={() => setEditingMetric(null)}
      metric={editingMetric}
      rateColors={rateColors || {}}
      onSave={(nextRateColors, onSuccess) => {
        onSaveRateColors?.(nextRateColors, onSuccess ?? (() => setEditingMetric(null)));
      }}
      isSaving={isSavingRateColors}
    />
    </>
  );
}
