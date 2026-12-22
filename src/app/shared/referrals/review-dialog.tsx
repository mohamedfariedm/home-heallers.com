'use client';

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PiXBold } from 'react-icons/pi';
import { ActionIcon } from '@/components/ui/action-icon';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Text, Title } from '@/components/ui/text';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { serverFieldErrors, useReviewFlag } from '@/framework/referrals';
import type { RiskFlag } from '@/types/referrals';
import { localized } from './format';
import { FieldError } from './ui';

/** Approve (optional note) or reject (required reason) one risk flag. */
export default function ReviewFlagDialog({
  flag,
  decision,
}: {
  flag: RiskFlag;
  decision: 'approve' | 'reject';
}) {
  const { t, i18n } = useTranslation('referrals');
  const { closeModal } = useModal();
  const review = useReviewFlag();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const isReject = decision === 'reject';

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isReject && !text.trim()) {
      setError(t('reject_reason_required'));
      return;
    }
    review.mutate(
      { id: flag.id, decision, text: text.trim() },
      {
        onSuccess: () => closeModal(),
        onError: (err) => {
          const fields = serverFieldErrors(err);
          setError(fields.reason || fields.note || fields.status || '');
        },
      }
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <Title as="h4" className="font-semibold">
          {isReject ? t('reject_title') : t('approve_title')}
        </Title>
        <ActionIcon size="sm" variant="text" onClick={closeModal}>
          <PiXBold className="h-auto w-5" />
        </ActionIcon>
      </div>
      <div className="rounded-md border border-gray-200 p-3 text-sm">
        <div>
          {t('referral')} #{flag.referral_id} · {localized(flag.reason_label, i18n.language) || flag.reason}
        </div>
      </div>
      <Text className="text-sm text-gray-600">{isReject ? t('reject_explain') : t('approve_explain')}</Text>
      <div>
        <Textarea
          label={isReject ? t('reject_reason_label') : t('approve_note_label')}
          rows={3}
          maxLength={500}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError('');
          }}
        />
        <FieldError message={error} />
      </div>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={closeModal}>
          {t('cancel')}
        </Button>
        <Button type="submit" color={isReject ? 'danger' : 'primary'} isLoading={review.isPending}>
          {isReject ? t('reject') : t('approve')}
        </Button>
      </div>
    </form>
  );
}

/** Details text for a flag, e.g. "14 in 24h (limit 10)". */
export function flagDetails(flag: RiskFlag, t: (key: string, opts?: any) => string): string {
  const d = flag.details || {};
  if (flag.reason === 'claim_spike' && d.claims_24h !== undefined) {
    return t('flag_claim_spike_details', { claims: d.claims_24h, limit: d.limit });
  }
  return '';
}
