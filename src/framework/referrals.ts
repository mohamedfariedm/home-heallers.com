import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import client from '@/framework/utils';
import type {
  Influencer,
  PageResult,
  ReferralAuditLog,
  ReferralDetails,
  ReferralOverview,
  ReferralPayout,
  ReferralRow,
  ReferralSettingsResponse,
  RiskFlag,
} from '@/types/referrals';

const ROOT = 'referrals';

export function serverMessage(err: any, fallback: string): string {
  return err?.response?.data?.message || err?.message || fallback;
}

/** First message per field from a Laravel 422. */
export function serverFieldErrors(err: any): Record<string, string> {
  const errors = err?.response?.data?.errors;
  if (!errors || typeof errors !== 'object') return {};
  const out: Record<string, string> = {};
  Object.entries<any>(errors).forEach(([field, msgs]) => {
    const first = Array.isArray(msgs) ? msgs[0] : msgs;
    if (first) out[field] = String(first);
  });
  return out;
}

/** Works for both a plain Laravel paginator and a resource collection (`meta`). */
function toPage<T>(res: any): PageResult<T> {
  const data = Array.isArray(res?.data) ? res.data : [];
  const total = Number(res?.meta?.total ?? res?.total ?? data.length) || 0;
  return { data, total };
}

function useSaved() {
  const queryClient = useQueryClient();
  const { t } = useTranslation('referrals');
  return {
    onSuccess(res: any) {
      toast.success(res?.data?.message || res?.message || t('saved'));
      queryClient.invalidateQueries({ queryKey: [ROOT] });
    },
    onError(err: any) {
      toast.error(serverMessage(err, t('save_failed')));
    },
  };
}

// ---- Settings and programs ---------------------------------------------------

export function useReferralSettings(enabled = true) {
  return useQuery<ReferralSettingsResponse, Error>({
    queryKey: [ROOT, 'settings'],
    queryFn: async () => (await client.referrals.settings())?.data,
    enabled,
  });
}

export function useUpdateReferralSettings() {
  const handlers = useSaved();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => client.referrals.updateSettings(data),
    ...handlers,
  });
}

export function useUpdateReferralProgram() {
  const handlers = useSaved();
  return useMutation({
    mutationFn: ({ key, data }: { key: string; data: Record<string, unknown> }) =>
      client.referrals.updateProgram(key, data),
    ...handlers,
  });
}

export function useReferralAuditLogs(params: string, enabled = true) {
  return useQuery<PageResult<ReferralAuditLog>, any>({
    queryKey: [ROOT, 'audit-logs', params],
    queryFn: async () => toPage<ReferralAuditLog>(await client.referrals.auditLogs(params)),
    enabled,
    retry: false,
  });
}

// ---- Influencers and deals ---------------------------------------------------

export function useInfluencers(params: string, enabled = true) {
  return useQuery<PageResult<Influencer>, any>({
    queryKey: [ROOT, 'influencers', params],
    queryFn: async () => toPage<Influencer>(await client.referrals.influencers(params)),
    enabled,
  });
}

export function useInfluencer(id?: string | number) {
  return useQuery<Influencer | null, any>({
    queryKey: [ROOT, 'influencer', String(id ?? '')],
    queryFn: async () => (await client.referrals.influencer(id!))?.data ?? null,
    enabled: id !== undefined && id !== null && id !== '',
  });
}

export function useSaveInfluencer() {
  const handlers = useSaved();
  return useMutation({
    mutationFn: ({ id, data }: { id?: number | string; data: Record<string, unknown> }) =>
      id ? client.referrals.updateInfluencer(id, data) : client.referrals.createInfluencer(data),
    ...handlers,
  });
}

export function useSaveDeal() {
  const handlers = useSaved();
  return useMutation({
    mutationFn: ({
      influencerId,
      dealId,
      data,
    }: {
      influencerId: number | string;
      dealId?: number | string;
      data: Record<string, unknown>;
    }) =>
      dealId
        ? client.referrals.updateDeal(influencerId, dealId, data)
        : client.referrals.createDeal(influencerId, data),
    ...handlers,
  });
}

// ---- Referrals ----------------------------------------------------------------

export function useReferrals(params: string, enabled = true) {
  return useQuery<PageResult<ReferralRow>, any>({
    queryKey: [ROOT, 'list', params],
    queryFn: async () => toPage<ReferralRow>(await client.referrals.list(params)),
    enabled,
  });
}

export function useReferral(id?: string | number) {
  return useQuery<ReferralDetails | null, any>({
    queryKey: [ROOT, 'detail', String(id ?? '')],
    queryFn: async () => (await client.referrals.show(id!))?.data ?? null,
    enabled: id !== undefined && id !== null && id !== '',
  });
}

export function useReferralOverview(params: string, enabled = true) {
  return useQuery<ReferralOverview | null, any>({
    queryKey: [ROOT, 'overview', params],
    queryFn: async () => (await client.referrals.overview(params))?.data ?? null,
    enabled,
  });
}

// ---- Risk review ------------------------------------------------------------

export function useRiskFlags(params: string, enabled = true) {
  return useQuery<PageResult<RiskFlag>, any>({
    queryKey: [ROOT, 'flags', params],
    queryFn: async () => toPage<RiskFlag>(await client.referrals.flags(params)),
    enabled,
  });
}

export function useReviewFlag() {
  const handlers = useSaved();
  return useMutation({
    mutationFn: ({
      id,
      decision,
      text,
    }: {
      id: number | string;
      decision: 'approve' | 'reject';
      text: string;
    }) =>
      decision === 'approve'
        ? client.referrals.approveFlag(id, text)
        : client.referrals.rejectFlag(id, text),
    ...handlers,
  });
}

// ---- Influencer statements ----------------------------------------------------

export function usePayouts(params: string, enabled = true) {
  return useQuery<PageResult<ReferralPayout>, any>({
    queryKey: [ROOT, 'payouts', params],
    queryFn: async () => toPage<ReferralPayout>(await client.referrals.payouts(params)),
    enabled,
  });
}

export function usePayout(id?: string | number) {
  return useQuery<ReferralPayout | null, any>({
    queryKey: [ROOT, 'payout', String(id ?? '')],
    queryFn: async () => (await client.referrals.payout(id!))?.data ?? null,
    enabled: id !== undefined && id !== null && id !== '',
  });
}

export function useGeneratePayouts() {
  const handlers = useSaved();
  return useMutation({
    mutationFn: (period: string) => client.referrals.generatePayouts(period),
    ...handlers,
  });
}

export function usePayoutAction() {
  const handlers = useSaved();
  return useMutation({
    mutationFn: ({
      id,
      action,
      reference,
    }: {
      id: number | string;
      action: 'approve' | 'mark-paid';
      reference?: string;
    }) =>
      action === 'approve'
        ? client.referrals.approvePayout(id)
        : client.referrals.markPayoutPaid(id, reference ?? ''),
    ...handlers,
  });
}

/** Downloads the statement CSV with the auth header and saves it. */
export async function downloadPayoutCsv(payout: Pick<ReferralPayout, 'id' | 'period'>) {
  const res = await client.referrals.exportPayout(payout.id);
  const url = URL.createObjectURL(res.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `referral-statement-${payout.id}-${payout.period}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
