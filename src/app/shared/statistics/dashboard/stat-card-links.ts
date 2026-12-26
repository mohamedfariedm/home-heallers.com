import type { StatisticsFilters } from './filters';

const LEAD_PAGES = [
  { type: 'operation', label: 'الوارد', path: '/customer-supports-operation-kanban' },
  { type: 'marketing', label: 'الصادر', path: '/customer-supports-marketing-kanban' },
  { type: 'seo', label: 'SEO', path: '/customer-supports-seo-kanban' },
] as const;

type LeadType = (typeof LEAD_PAGES)[number]['type'];

export type StatCardTarget = {
  href?: string;
  /** The number spans several list pages: the user picks one. */
  links?: Array<{ label: string; href: string }>;
};

const ACTIVE_DOCTORS_HREF = '/doctors?status=1';

/** List pages showing what each home card counted, under the same home filters. */
export function buildStatCardTargets(
  filters: StatisticsFilters
): Record<string, StatCardTarget> {
  const dates = new URLSearchParams();
  if (filters.date_from) dates.set('date_from', filters.date_from);
  if (filters.date_to) dates.set('date_to', filters.date_to);
  const hasDates = Boolean(filters.date_from || filters.date_to);
  const sources = filters.source_campaigns?.length
    ? filters.source_campaigns.join(',')
    : undefined;
  const statuses = filters.reservation_statuses?.length
    ? filters.reservation_statuses.join(',')
    : undefined;
  const leadTypes = filters.customer_support_types ?? [];

  const withParams = (path: string, base: URLSearchParams, extra: Record<string, string> = {}) => {
    const params = new URLSearchParams(base.toString());
    Object.entries(extra).forEach(([key, value]) => params.set(key, value));
    const query = params.toString();
    return query ? `${path}?${query}` : path;
  };

  // Lists with a default range need the marker to keep "all time".
  const allTime = new URLSearchParams(dates.toString());
  if (!hasDates) allTime.set('all_dates', '1');

  const reservationBase = new URLSearchParams(allTime.toString());
  if (filters.doctor_id) reservationBase.set('doctor_id_equal', filters.doctor_id);
  if (filters.client_id) reservationBase.set('client_id_equal', filters.client_id);
  if (filters.center_id) reservationBase.set('center_id_equal', filters.center_id);
  if (sources) reservationBase.set('source_campaign_equal', sources);

  const reservations = (extra: Record<string, string> = {}, withStatuses = true): StatCardTarget => ({
    href: withParams('/reservations', reservationBase, {
      ...(withStatuses && statuses ? { status_equal: statuses } : {}),
      ...extra,
    }),
  });

  const leadBase = new URLSearchParams(allTime.toString());
  if (sources) leadBase.set('source_campaign_equal', sources);

  const leads = (types: readonly LeadType[], extra: Record<string, string> = {}): StatCardTarget => {
    const pages = LEAD_PAGES.filter(
      (page) =>
        types.includes(page.type) && (leadTypes.length === 0 || leadTypes.includes(page.type))
    ).map((page) => ({
      label: page.label,
      href: withParams(page.path, leadBase, { type: page.type, page: '1', ...extra }),
    }));
    return pages.length === 1 ? { href: pages[0].href } : { links: pages };
  };
  const every = LEAD_PAGES.map((page) => page.type);
  const qualified = { qualified: '1' };

  // The invoices list cannot filter by center or source campaign.
  const invoiceBase = new URLSearchParams(dates.toString());
  if (filters.doctor_id) invoiceBase.set('doctor_id', filters.doctor_id);
  if (filters.client_id) invoiceBase.set('client_id', filters.client_id);
  const invoices: StatCardTarget =
    filters.center_id || sources ? {} : { href: withParams('/invoices', invoiceBase) };

  return {
    'Reservation Rate': reservations({ status_equal: '3,5' }, false),
    'Conversion Rate':
      leadTypes.length > 0 ? leads(every, { converted: '1' }) : reservations({ filter: 'from_lead' }, false),
    'Repeat Clients': reservations({ filter: 'multiple_bookings' }, false),
    'Total Reservations': reservations(),
    'Total Sessions': reservations(),
    'Total Revenue': reservations({ filter: 'collected' }),
    'Total Invoices': invoices,
    'Active Doctors': { href: ACTIVE_DOCTORS_HREF },
    'New Clients': { href: withParams('/clients', dates) },
    'Support Tickets': leads(every),
    'Total Leads': leads(every),
    'Inbound Leads': leads(['operation']),
    'Outbound Leads': leads(['marketing']),
    'Lead Quality Rate': leads(every, qualified),
    'Qualified Leads': leads(every, qualified),
    'Inbound Quality Rate': leads(['operation'], qualified),
    'Inbound Qualified': leads(['operation'], qualified),
    'Outbound Quality Rate': leads(['marketing'], qualified),
    'Outbound Qualified': leads(['marketing'], qualified),
  };
}
