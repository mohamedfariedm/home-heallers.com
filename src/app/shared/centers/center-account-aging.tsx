'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui/text';
import type { CenterAging } from '@/types/b2b';

const SEGMENTS = [
  { key: 'current', color: 'bg-emerald-500', labelKey: 'aging_current' },
  { key: 'd1_30', color: 'bg-amber-400', labelKey: 'aging_d1_30' },
  { key: 'd31_60', color: 'bg-orange-500', labelKey: 'aging_d31_60' },
  { key: 'd60_plus', color: 'bg-red-500', labelKey: 'aging_d60_plus' },
] as const;

function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

export default function CenterAccountAging({
  aging,
}: {
  aging?: CenterAging | null;
}) {
  const { t } = useTranslation('center-account');

  const segments = useMemo(
    () =>
      SEGMENTS.map((segment) => ({
        ...segment,
        amount: Number(aging?.[segment.key] ?? 0) || 0,
      })),
    [aging]
  );

  const total = useMemo(
    () => segments.reduce((sum, segment) => sum + segment.amount, 0),
    [segments]
  );

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <Text className="mb-3 text-sm font-semibold">{t('aging_title')}</Text>

      <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-100">
        {segments.map((segment) => {
          const share = total > 0 ? (segment.amount / total) * 100 : 0;
          if (share <= 0) return null;
          return (
            <div
              key={segment.key}
              className={segment.color}
              style={{ width: `${share}%` }}
              title={`${t(segment.labelKey)}: ${money(segment.amount)}`}
            />
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        {segments.map((segment) => {
          const share = total > 0 ? (segment.amount / total) * 100 : 0;
          return (
            <div key={segment.key} className="flex items-center gap-2 text-xs">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${segment.color}`}
              />
              <span className="text-gray-600">{t(segment.labelKey)}</span>
              <span className="ms-auto font-medium text-gray-900">
                {money(segment.amount)}
                {total > 0 ? (
                  <span className="ms-1 text-gray-400">
                    ({share.toFixed(0)}%)
                  </span>
                ) : null}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
