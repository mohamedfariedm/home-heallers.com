import { ALL_DATES_PARAM } from '@/utils/default-date-range';

/** API resources with their own dashboard page. Others open on the page the card is on. */
const RESOURCE_PAGES: Record<string, string> = {
  clients: '/clients',
};

/**
 * Turn a statistics card API link into a dashboard URL.
 *
 * A link without dates means "all time": it is marked so the list page does not
 * add its default range and show fewer rows than the card counted.
 */
export function statLinkToHref(
  apiLink: string | null | undefined,
  currentPath: string
): string | undefined {
  if (!apiLink) return undefined;

  let url: URL;
  try {
    url = new URL(apiLink, 'http://localhost');
  } catch {
    return undefined;
  }

  const resource = url.pathname.replace(/\/+$/, '').split('/').pop() ?? '';
  const page = RESOURCE_PAGES[resource];
  const params = new URLSearchParams(url.search);

  if (!page && !params.get('date_from') && !params.get('date_to')) {
    params.set(ALL_DATES_PARAM, '1');
  }

  const query = params.toString();
  const path = page ?? currentPath;
  return query ? `${path}?${query}` : path;
}

/** Same link narrowed to several source campaigns (`null` = not specified). */
export function withSourceCampaigns(
  apiLink: string | null | undefined,
  campaigns: Array<string | null | undefined>
): string | undefined {
  if (!apiLink || campaigns.length === 0) return undefined;
  const url = new URL(apiLink, 'http://localhost');
  url.searchParams.set(
    'source_campaign_equal',
    campaigns.map((campaign) => campaign || 'null').join(',')
  );
  return url.toString();
}
