'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { PiXBold } from 'react-icons/pi';
import { ActionIcon } from '@/components/ui/action-icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Title } from '@/components/ui/text';
import { routes } from '@/config/routes';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { serverFieldErrors, useSaveDeal, useSaveInfluencer } from '@/framework/referrals';
import type { Influencer, InfluencerDeal } from '@/types/referrals';
import { apiDateToInput, formatMoney, formatNumber } from './format';
import { FieldError, ReasonField, selectCls } from './ui';

function ModalHeader({ title }: { title: string }) {
  const { closeModal } = useModal();
  return (
    <div className="flex items-center justify-between">
      <Title as="h4" className="font-semibold">
        {title}
      </Title>
      <ActionIcon size="sm" variant="text" onClick={closeModal}>
        <PiXBold className="h-auto w-5" />
      </ActionIcon>
    </div>
  );
}

export function InfluencerFormModal({ influencer }: { influencer?: Influencer }) {
  const { t } = useTranslation('referrals');
  const { closeModal } = useModal();
  const save = useSaveInfluencer();
  const router = useRouter();
  const isEdit = Boolean(influencer);
  const [name, setName] = useState(influencer?.name ?? '');
  const [mobile, setMobile] = useState(influencer?.mobile ?? '');
  const [status, setStatus] = useState<string>(influencer?.status ?? 'active');
  const [note, setNote] = useState(influencer?.note ?? '');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const data: Record<string, unknown> = {};
    if (!isEdit || name.trim() !== influencer!.name) data.name = name.trim();
    if (!isEdit || mobile.trim() !== influencer!.mobile) data.mobile = mobile.trim();
    if (!isEdit || status !== influencer!.status) data.status = status;
    if (!isEdit || (note.trim() || null) !== (influencer!.note || null)) data.note = note.trim() || null;
    if (isEdit && Object.keys(data).length === 0) {
      closeModal();
      return;
    }
    if (isEdit) data.reason = reason.trim() || null;

    save.mutate(
      { id: influencer?.id, data },
      {
        onSuccess: (res: any) => {
          closeModal();
          // A new influencer earns nothing until they have a code: go straight to that step.
          const newId = isEdit ? null : res?.data?.data?.id;
          if (newId) router.push(routes.referrals.influencer(newId));
        },
        onError: (err) => setErrors(serverFieldErrors(err)),
      }
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 p-6">
      <ModalHeader title={isEdit ? t('influencer_edit') : t('influencer_new')} />
      {!isEdit && <p className="text-sm text-gray-600">{t('influencer_new_hint')}</p>}
      <div>
        <Input label={t('field_name')} value={name} onChange={(e) => setName(e.target.value)} />
        <FieldError message={errors.name} />
      </div>
      <div>
        <Input
          label={t('field_mobile')}
          dir="ltr"
          placeholder="05XXXXXXXX"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
        />
        <FieldError message={errors.mobile} />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-900">{t('field_status')}</label>
        <select className={`${selectCls} w-full`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="active">{t('influencer_status_active')}</option>
          <option value="inactive">{t('influencer_status_inactive')}</option>
        </select>
        {status === 'inactive' && (
          <p className="mt-1 text-xs text-amber-700">{t('influencer_inactive_hint')}</p>
        )}
        <FieldError message={errors.status} />
      </div>
      <div>
        <Textarea label={t('field_note')} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <FieldError message={errors.note} />
      </div>
      {isEdit && <ReasonField value={reason} onChange={setReason} error={errors.reason} />}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={closeModal}>
          {t('cancel')}
        </Button>
        <Button type="submit" isLoading={save.isPending}>
          {t('save')}
        </Button>
      </div>
    </form>
  );
}

const startOfDay = (date: string) => (date ? `${date} 00:00:00` : null);
const endOfDay = (date: string) => (date ? `${date} 23:59:59` : null);

export function DealFormModal({
  influencerId,
  deal,
}: {
  influencerId: number;
  deal?: InfluencerDeal;
}) {
  const { t, i18n } = useTranslation('referrals');
  const locale = i18n.language;
  const { closeModal } = useModal();
  const save = useSaveDeal();
  const isEdit = Boolean(deal);
  const [code, setCode] = useState(deal?.code ?? '');
  const [fixedAmount, setFixedAmount] = useState(deal ? String(deal.fixed_amount) : '');
  const [budgetCap, setBudgetCap] = useState(deal?.budget_cap != null ? String(deal.budget_cap) : '');
  const [startsAt, setStartsAt] = useState(apiDateToInput(deal?.starts_at));
  const [endsAt, setEndsAt] = useState(apiDateToInput(deal?.ends_at));
  const [isActive, setIsActive] = useState(deal?.is_active ?? true);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const amountNumber = Number(fixedAmount);
  const capNumber = Number(budgetCap);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const data: Record<string, unknown> = {};
    const amount = fixedAmount.trim() === '' ? null : Number(fixedAmount);
    const cap = budgetCap.trim() === '' ? null : Number(budgetCap);

    if (!isEdit) {
      Object.assign(data, {
        code: code.trim().toUpperCase(),
        program_key: 'influencer_client',
        fixed_amount: amount,
        budget_cap: cap,
        starts_at: startOfDay(startsAt),
        ends_at: endOfDay(endsAt),
        is_active: isActive,
      });
    } else {
      if (amount !== deal!.fixed_amount) data.fixed_amount = amount;
      if (cap !== deal!.budget_cap) data.budget_cap = cap;
      if (startsAt !== apiDateToInput(deal!.starts_at)) data.starts_at = startOfDay(startsAt);
      if (endsAt !== apiDateToInput(deal!.ends_at)) data.ends_at = endOfDay(endsAt);
      if (isActive !== deal!.is_active) data.is_active = isActive;
      if (Object.keys(data).length === 0) {
        closeModal();
        return;
      }
      data.reason = reason.trim() || null;
    }

    save.mutate(
      { influencerId, dealId: deal?.id, data },
      {
        onSuccess: () => closeModal(),
        onError: (err) => setErrors(serverFieldErrors(err)),
      }
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 p-6">
      <ModalHeader title={isEdit ? t('deal_edit', { code: deal?.code ?? '' }) : t('deal_new')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Input
            label={t('field_code')}
            dir="ltr"
            value={code}
            disabled={isEdit}
            maxLength={20}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            helperText={isEdit ? t('code_locked') : t('code_hint')}
          />
          <FieldError message={errors.code} />
        </div>
        <div>
          <Input
            type="number"
            step="0.01"
            min={0}
            label={t('field_fixed_amount')}
            value={fixedAmount}
            onChange={(e) => setFixedAmount(e.target.value)}
            helperText={t('fixed_amount_hint')}
          />
          <FieldError message={errors.fixed_amount} />
        </div>
        <div className="sm:col-span-2">
          <Input
            type="number"
            step="0.01"
            min={0}
            label={t('field_budget_cap')}
            value={budgetCap}
            onChange={(e) => setBudgetCap(e.target.value)}
            helperText={t('budget_cap_hint')}
          />
          <FieldError message={errors.budget_cap} />
        </div>
        <div>
          <Input type="date" label={t('field_starts_at')} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          <FieldError message={errors.starts_at} />
        </div>
        <div>
          <Input type="date" label={t('field_ends_at')} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          <FieldError message={errors.ends_at} />
        </div>
      </div>
      {amountNumber > 0 && (
        <p className="rounded-md bg-[#143087]/5 p-3 text-sm leading-6 text-gray-800">
          {t('deal_sentence', { amount: formatMoney(amountNumber, locale) })}{' '}
          {capNumber > 0
            ? t('deal_sentence_limit', {
                limit: formatMoney(capNumber, locale),
                friends: formatNumber(Math.floor(capNumber / amountNumber), locale),
              })
            : t('deal_sentence_no_limit')}
        </p>
      )}
      <FieldError message={errors.program_key} />
      <Switch label={t('field_deal_active')} checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
      <FieldError message={errors.is_active} />
      <p className="text-xs text-gray-500">{t('deal_creator_hint')}</p>
      {isEdit && <ReasonField value={reason} onChange={setReason} error={errors.reason} />}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={closeModal}>
          {t('cancel')}
        </Button>
        <Button type="submit" isLoading={save.isPending}>
          {t('save')}
        </Button>
      </div>
    </form>
  );
}
