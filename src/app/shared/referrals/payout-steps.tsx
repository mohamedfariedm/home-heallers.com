'use client';

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { PiCheckBold, PiDownloadSimpleBold } from 'react-icons/pi';
import { Button } from '@/components/ui/button';
import { downloadPayoutCsv, serverMessage } from '@/framework/referrals';
import type { PayoutStatus, ReferralPayout } from '@/types/referrals';
import cn from '@/utils/class-names';
import { formatNumber } from './format';

const STEPS: PayoutStatus[] = ['draft', 'approved', 'paid'];

/**
 * The three steps of an influencer statement. With a status, finished steps are ticked and the
 * current one is highlighted; without one it only explains the order.
 */
export function PayoutSteps({
  status,
  details,
}: {
  status?: PayoutStatus;
  details?: Partial<Record<PayoutStatus, React.ReactNode>>;
}) {
  const { t, i18n } = useTranslation('referrals');
  // A statement in status X has finished step X; the next one is what is waiting.
  const done = status ? STEPS.indexOf(status) + 1 : 0;

  return (
    <ol className="grid gap-3 md:grid-cols-3">
      {STEPS.map((step, index) => {
        const isDone = index < done;
        const isNext = Boolean(status) && index === done;
        return (
          <li
            key={step}
            aria-current={isNext ? 'step' : undefined}
            className={cn(
              'flex gap-3 rounded-lg border bg-white p-4',
              isNext ? 'border-[#143087] ring-1 ring-[#143087]' : 'border-gray-200'
            )}
          >
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                isDone ? 'bg-green-600 text-white' : isNext || !status ? 'bg-[#143087] text-white' : 'bg-gray-200 text-gray-600'
              )}
            >
              {isDone ? <PiCheckBold className="h-4 w-4" /> : formatNumber(index + 1, i18n.language)}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-gray-900">{t(`payout_step_${step}`)}</div>
              <div className="mt-0.5 text-xs leading-5 text-gray-500">
                {(isDone && details?.[step]) || t(`payout_step_${step}_hint`)}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DownloadStatementButton({
  payout,
  size,
}: {
  payout: Pick<ReferralPayout, 'id' | 'period'>;
  size?: 'sm';
}) {
  const { t } = useTranslation('referrals');
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      await downloadPayoutCsv(payout);
    } catch (err) {
      toast.error(serverMessage(err, t('load_error')));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size={size}
      className="flex items-center gap-2 whitespace-nowrap"
      isLoading={downloading}
      onClick={download}
    >
      <PiDownloadSimpleBold className="h-4 w-4" />
      {t('export_csv')}
    </Button>
  );
}
