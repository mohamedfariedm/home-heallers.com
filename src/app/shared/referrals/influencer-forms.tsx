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
import { CommissionFields, commissionChanges, commissionPayload, commissionValues } from './commission';
import { apiDateToInput } from './format';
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
  // A new influencer gets their first code here. With one code, what it earns is edited here too.
  const deals = influencer?.deals ?? [];
  const onlyDeal = deals.length === 1 ? deals[0] : undefined;
  const [code, setCode] = useState('');
  const [commission, setCommission] = useState(() => commissionValues(onlyDeal));
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const data: Record<string, unknown> = {};
    if (!isEdit) {
      data.deal = { code: code.trim(), program_key: 'influencer_client', ...commissionPayload(commission) };
    } else if (onlyDeal) {
      const changes = commissionChanges(onlyDeal, commission);
      if (Object.keys(changes).length > 0) data.deal = { id: onlyDeal.id, ...changes };
    }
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
      <div className="grid gap-4 sm:grid-cols-2">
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
      </div>
      {isEdit && (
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
      )}
      <div>
        <Textarea label={t('field_note')} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <FieldError message={errors.note} />
      </div>
      {(!isEdit || onlyDeal) && (
        <div className="space-y-4 border-t border-gray-200 pt-4">
          <h5 className="text-sm font-semibold text-gray-900">
            {onlyDeal ? t('commission_section_edit', { code: onlyDeal.code ?? '' }) : t('commission_section_new')}
          </h5>
          {!isEdit && (
            <div>
              <Input
                label={t('field_code')}
                dir="ltr"
                value={code}
                maxLength={20}
                onChange={(e) => setCode(cleanCode(e.target.value))}
                helperText={t('code_hint')}
              />
              <FieldError message={errors['deal.code'] || errors['deal.program_key']} />
            </div>
          )}
          <CommissionFields
            values={commission}
            onChange={setCommission}
            errors={errors}
            errorPrefix="deal."
            deal={onlyDeal}
          />
          {!isEdit && <p className="text-xs text-gray-500">{t('deal_creator_hint')}</p>}
        </div>
      )}
      {deals.length > 1 && <p className="text-sm text-gray-600">{t('commission_many_codes')}</p>}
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

const cleanCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');
const startOfDay = (date: string) => (date ? `${date} 00:00:00` : null);
const endOfDay = (date: string) => (date ? `${date} 23:59:59` : null);

export function DealFormModal({
  influencerId,
  deal,
}: {
  influencerId: number;
  deal?: InfluencerDeal;
}) {
  const { t } = useTranslation('referrals');
  const { closeModal } = useModal();
  const save = useSaveDeal();
  const isEdit = Boolean(deal);
  const [code, setCode] = useState(deal?.code ?? '');
  const [commission, setCommission] = useState(() => commissionValues(deal));
  const [startsAt, setStartsAt] = useState(apiDateToInput(deal?.starts_at));
  const [endsAt, setEndsAt] = useState(apiDateToInput(deal?.ends_at));
  const [isActive, setIsActive] = useState(deal?.is_active ?? true);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const data: Record<string, unknown> = {};

    if (!isEdit) {
      Object.assign(data, {
        code: code.trim().toUpperCase(),
        program_key: 'influencer_client',
        ...commissionPayload(commission),
        starts_at: startOfDay(startsAt),
        ends_at: endOfDay(endsAt),
        is_active: isActive,
      });
    } else {
      Object.assign(data, commissionChanges(deal!, commission));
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
      <div>
        <Input
          label={t('field_code')}
          dir="ltr"
          value={code}
          disabled={isEdit}
          maxLength={20}
          onChange={(e) => setCode(cleanCode(e.target.value))}
          helperText={isEdit ? t('code_locked') : t('code_hint')}
        />
        <FieldError message={errors.code} />
      </div>
      <CommissionFields values={commission} onChange={setCommission} errors={errors} deal={deal} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Input type="date" label={t('field_starts_at')} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          <FieldError message={errors.starts_at} />
        </div>
        <div>
          <Input type="date" label={t('field_ends_at')} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          <FieldError message={errors.ends_at} />
        </div>
      </div>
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
