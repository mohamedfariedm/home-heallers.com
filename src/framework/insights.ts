import { keepPreviousData, useQuery } from '@tanstack/react-query';
import client from '@/framework/utils';
import type {
  CancellationQualityResponse,
  CapacityDemandParams,
  CapacityDemandResponse,
  ChannelCohortResponse,
  CouponRoiResponse,
  FunnelResponse,
  InsightsEnvelope,
  InsightsPeriodParams,
  ReconciliationResponse,
} from '@/types/insights';

/** Server caches every report for 5 minutes: do not refetch on focus/mount. */
const STALE_TIME_MS = 5 * 60 * 1000;

/** Drop empty filter values so they never reach the query string. */
export function cleanParams<T extends object>(params?: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') out[key] = value;
  });
  return out;
}

export const insightsKeys = {
  all: ['insights'] as const,
  report: (name: string, params: Record<string, unknown>) =>
    ['insights', name, params] as const,
};

function useInsightsReport<T>(
  name: string,
  params: Record<string, unknown>,
  fetcher: (params: Record<string, unknown>) => Promise<unknown>,
  enabled: boolean
) {
  return useQuery<InsightsEnvelope<T>, Error & { response?: { status?: number } }>({
    queryKey: insightsKeys.report(name, params),
    queryFn: () => fetcher(params) as Promise<InsightsEnvelope<T>>,
    enabled,
    staleTime: STALE_TIME_MS,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
    // 403 (permission) and 422 (range too long) will not fix themselves.
    retry: false,
  });
}

export function useFunnelInsights(params: InsightsPeriodParams, enabled = true) {
  return useInsightsReport<FunnelResponse>(
    'funnel',
    cleanParams(params),
    (p) => client.insights.funnel(p),
    enabled
  );
}

export function useChannelCohortInsights(
  params: InsightsPeriodParams,
  enabled = true
) {
  return useInsightsReport<ChannelCohortResponse>(
    'channel-cohort',
    cleanParams(params),
    (p) => client.insights.channelCohort(p),
    enabled
  );
}

export function useReconciliationInsights(
  params: InsightsPeriodParams,
  enabled = true
) {
  return useInsightsReport<ReconciliationResponse>(
    'reconciliation',
    cleanParams(params),
    (p) => client.insights.reconciliation(p),
    enabled
  );
}

export function useCouponRoiInsights(params: InsightsPeriodParams, enabled = true) {
  return useInsightsReport<CouponRoiResponse>(
    'coupons',
    cleanParams(params),
    (p) => client.insights.coupons(p),
    enabled
  );
}

export function useCancellationQualityInsights(
  params: InsightsPeriodParams,
  enabled = true
) {
  return useInsightsReport<CancellationQualityResponse>(
    'cancellation-quality',
    cleanParams(params),
    (p) => client.insights.cancellationQuality(p),
    enabled
  );
}

export function useCapacityDemandInsights(
  params: CapacityDemandParams,
  enabled = true
) {
  return useInsightsReport<CapacityDemandResponse>(
    'capacity-demand',
    cleanParams(params),
    (p) => client.insights.capacityDemand(p),
    enabled
  );
}
