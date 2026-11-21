'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  useForm,
  useFieldArray,
  type SubmitHandler,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PiPlusBold, PiTrashBold, PiXBold } from 'react-icons/pi';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Title, Text } from '@/components/ui/text';
import { Badge } from '@/components/ui/badge';
import Spinner from '@/components/ui/spinner';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useCenters } from '@/framework/centers';
import { useServices } from '@/framework/services';
import { useDoctors } from '@/framework/doctors';
import { useCities } from '@/framework/cities';
import { useStates } from '@/framework/states';
import {
  useCenterB2bContext,
  useCreateB2bReservation,
} from '@/framework/b2b';
import {
  b2bReservationFormSchema,
  type B2bReservationFormInput,
} from '@/utils/validators/b2b-reservation-form.schema';
import { calculateSessionsGrandTotal } from '@/utils/b2b/session-totals';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { useTranslation } from 'react-i18next';

export default function B2bReservationForm({
  onBack,
}: {
  onBack?: () => void;
}) {
  const { t } = useTranslation('reservations');
  const { closeModal } = useModal();
  const { data: centersData, isLoading: centersLoading } = useCenters(
    'b2b_ready=1&limit=500'
  );
  const { data: servicesData, isLoading: servicesLoading } = useServices(
    'limit=1000'
  );
  const { data: doctorsData, isLoading: doctorsLoading } = useDoctors('');
  const { data: citiesData } = useCities('');
  const { data: statesData } = useStates('');
  const { mutateAsync: createB2b, isPending } = useCreateB2bReservation();

  const [referralId, setReferralId] = useState<string | null>(null);
  const [priceBlockMessage, setPriceBlockMessage] = useState<string | null>(
    null
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<B2bReservationFormInput>({
    resolver: zodResolver(b2bReservationFormSchema),
    defaultValues: {
      center_id: '',
      service_id: '',
      doctor_id: '',
      patient_name: '',
      patient_national_id: '',
      patient_mobile: '',
      notes: '',
      address_city_id: '',
      address_state_id: '',
      address_text: '',
      dates: [{ date: '', time: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'dates',
  });

  const centerId = watch('center_id');
  const serviceId = watch('service_id');
  const dates = watch('dates');

  const { data: contextResponse, isFetching: contextLoading } =
    useCenterB2bContext(
      centerId ? Number(centerId) : null,
      serviceId ? Number(serviceId) : null
    );

  const context = contextResponse?.data ?? contextResponse;

  useEffect(() => {
    if (!centerId || !serviceId) {
      setPriceBlockMessage(null);
      return;
    }
    if (contextLoading) return;
    if (!context?.price) {
      setPriceBlockMessage(
        t(
          'b2b_price_missing',
          'No contract price for this center and service. Booking is blocked.'
        )
      );
    } else {
      setPriceBlockMessage(null);
    }
  }, [centerId, serviceId, context, contextLoading, t]);

  const centers = useMemo(() => {
    const list = centersData?.data ?? [];
    return Array.isArray(list) ? list : [];
  }, [centersData]);

  const services = useMemo(() => {
    const list = servicesData?.data ?? [];
    return Array.isArray(list) ? list : [];
  }, [servicesData]);

  const doctors = useMemo(() => {
    const list = doctorsData?.data ?? [];
    return Array.isArray(list) ? list : [];
  }, [doctorsData]);

  const cities = useMemo(() => {
    const list = (citiesData?.data ?? []).filter(
      (c: any) => c.status === '1' || c.status === 'Published'
    );
    return list;
  }, [citiesData]);

  const selectedCityId = watch('address_city_id');
  const states = useMemo(() => {
    const list = (statesData?.data ?? []).filter(
      (s: any) => s.status === '1' || s.status === 'Published'
    );
    if (!selectedCityId) return list;
    return list.filter((s: any) => String(s.city?.id) === selectedCityId);
  }, [statesData, selectedCityId]);

  const sessionCount = Array.isArray(dates)
    ? dates.filter((d) => d.date && d.time).length
    : 0;

  const localTotals =
    context?.price && sessionCount > 0
      ? calculateSessionsGrandTotal(
          {
            unit_price: context.price.unit_price,
            price_includes_vat: !!context.price.price_includes_vat,
            discount_pct: context.price.discount_pct,
            vat_rate: context.vat_rate ?? '15.00',
          },
          sessionCount
        )
      : context?.session_unit;

  const onSubmit: SubmitHandler<B2bReservationFormInput> = async (data) => {
    if (!context?.price) {
      setPriceBlockMessage(
        t(
          'b2b_price_missing',
          'No contract price for this center and service. Booking is blocked.'
        )
      );
      return;
    }

    try {
      const result = await createB2b({
        center_id: Number(data.center_id),
        service_id: Number(data.service_id),
        doctor_id: data.doctor_id ? Number(data.doctor_id) : undefined,
        patient: {
          name: data.patient_name,
          national_id: data.patient_national_id,
          mobile: data.patient_mobile,
        },
        dates: data.dates.map((d) => ({ date: d.date, time: d.time })),
        address: {
          city_id: data.address_city_id
            ? Number(data.address_city_id)
            : undefined,
          state_id: data.address_state_id
            ? Number(data.address_state_id)
            : undefined,
          address: data.address_text || undefined,
        },
        notes: data.notes || undefined,
      });

      const referral =
        result?.referral_id ??
        result?.data?.referral_id ??
        null;
      setReferralId(referral);
    } catch (err: any) {
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        Object.entries(serverErrors).forEach(([field, msgs]) => {
          const message = Array.isArray(msgs) ? msgs[0] : msgs;
          if (!message) return;
          const mapped =
            field.startsWith('patient.')
              ? field.replace('patient.', 'patient_')
              : field;
          setError(mapped as any, {
            type: 'server',
            message: String(message),
          });
        });
      }
    }
  };

  if (referralId) {
    return (
      <div className="w-full max-w-lg space-y-4 p-6">
        <div className="flex items-center justify-between">
          <Title as="h4" className="text-xl">
            {t('b2b_booking_created', 'B2B booking created')}
          </Title>
          <Button variant="text" onClick={closeModal} className="h-auto p-1">
            <PiXBold className="h-5 w-5" />
          </Button>
        </div>
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <Text className="text-sm text-gray-600">
            {t('referral_id', 'Referral ID')}
          </Text>
          <Text className="mt-1 text-lg font-semibold text-gray-900">
            {referralId}
          </Text>
        </div>
        <Button onClick={closeModal} className="w-full">
          {t('close', 'Close')}
        </Button>
      </div>
    );
  }

  return (
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Title as="h4" className="text-xl">
            {t('b2b_create_title', 'Create B2B reservation')}
          </Title>
          <Badge color="info" className="mt-1">
            Contract B2B
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {onBack ? (
            <Button type="button" variant="outline" size="sm" onClick={onBack}>
              {t('back', 'Back')}
            </Button>
          ) : null}
          <Button variant="text" onClick={closeModal} className="h-auto p-1">
            <PiXBold className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 px-6 pb-6"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">
              {t('center', 'Center')} *
            </label>
            <select
              {...register('center_id')}
              disabled={centersLoading}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">
                {centersLoading ? 'Loading...' : 'Select B2B-ready center'}
              </option>
              {centers.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `${c.code} — ` : ''}
                  {resolveLocalizedName(c.name)}
                </option>
              ))}
            </select>
            {errors.center_id ? (
              <p className="mt-1 text-sm text-red-500">
                {errors.center_id.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              {t('service', 'Service')} *
            </label>
            <select
              {...register('service_id')}
              disabled={servicesLoading}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">Select service</option>
              {services.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {resolveLocalizedName(s.name)}
                </option>
              ))}
            </select>
            {errors.service_id ? (
              <p className="mt-1 text-sm text-red-500">
                {errors.service_id.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              {t('doctor', 'Doctor')} ({t('optional', 'optional')})
            </label>
            <select
              {...register('doctor_id')}
              disabled={doctorsLoading}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">—</option>
              {doctors.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {resolveLocalizedName(d.name)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(contextLoading || context || priceBlockMessage) && (
          <div
            className={`rounded-lg border p-4 text-sm ${
              priceBlockMessage
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-gray-200 bg-gray-50 text-gray-800'
            }`}
          >
            {contextLoading ? (
              <div className="flex items-center gap-2">
                <Spinner size="sm" /> Loading contract context…
              </div>
            ) : priceBlockMessage ? (
              <p>{priceBlockMessage}</p>
            ) : context?.price ? (
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <div>
                  <Text className="text-xs text-gray-500">Unit price</Text>
                  <Text className="font-medium">
                    {context.price.unit_price}
                    {context.price.price_includes_vat ? ' (incl. VAT)' : ''}
                  </Text>
                </div>
                <div>
                  <Text className="text-xs text-gray-500">Discount %</Text>
                  <Text className="font-medium">
                    {context.price.discount_pct}
                  </Text>
                </div>
                <div>
                  <Text className="text-xs text-gray-500">Payment terms</Text>
                  <Text className="font-medium">
                    {context.center?.payment_terms_days ?? '—'} days
                  </Text>
                </div>
                <div>
                  <Text className="text-xs text-gray-500">
                    Session total ({sessionCount || 1}×)
                  </Text>
                  <Text className="font-medium">
                    {localTotals?.total ?? context.session_unit?.total ?? '—'}
                  </Text>
                </div>
              </div>
            ) : null}
          </div>
        )}

        <div>
          <Title as="h6" className="mb-2 text-sm font-semibold">
            {t('patient', 'Patient')}
          </Title>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Input
              label={`${t('patient_name', 'Name')} *`}
              {...register('patient_name')}
              error={errors.patient_name?.message}
            />
            <Input
              label={`${t('national_id', 'National ID')} *`}
              {...register('patient_national_id')}
              error={errors.patient_national_id?.message}
            />
            <Input
              label={`${t('mobile', 'Mobile')} *`}
              {...register('patient_mobile')}
              error={errors.patient_mobile?.message}
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <Title as="h6" className="text-sm font-semibold">
              {t('sessions', 'Sessions')}
            </Title>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => append({ date: '', time: '' })}
            >
              <PiPlusBold className="me-1 h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="space-y-2">
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-start gap-2">
                <Input
                  type="date"
                  label={index === 0 ? 'Date' : undefined}
                  {...register(`dates.${index}.date`)}
                  error={errors.dates?.[index]?.date?.message}
                />
                <Input
                  type="time"
                  label={index === 0 ? 'Time' : undefined}
                  {...register(`dates.${index}.time`)}
                  error={errors.dates?.[index]?.time?.message}
                />
                {fields.length > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-6"
                    onClick={() => remove(index)}
                  >
                    <PiTrashBold className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
          {typeof errors.dates?.message === 'string' ? (
            <p className="mt-1 text-sm text-red-500">{errors.dates.message}</p>
          ) : null}
        </div>

        <div>
          <Title as="h6" className="mb-2 text-sm font-semibold">
            {t('address', 'Address')}
          </Title>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">City</label>
              <select
                {...register('address_city_id')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              >
                <option value="">—</option>
                {cities.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {resolveLocalizedName(c.name)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">State</label>
              <select
                {...register('address_state_id')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              >
                <option value="">—</option>
                {states.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {resolveLocalizedName(s.name)}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <Textarea
                label="Address"
                {...register('address_text')}
                rows={2}
              />
            </div>
          </div>
        </div>

        <Textarea label={t('notes', 'Notes')} {...register('notes')} rows={2} />

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={closeModal}>
            {t('cancel', 'Cancel')}
          </Button>
          <Button
            type="submit"
            disabled={isPending || !!priceBlockMessage || !context?.price}
          >
            {isPending ? <Spinner size="sm" className="me-2" /> : null}
            {t('create_b2b', 'Create B2B booking')}
          </Button>
        </div>
      </form>
    </div>
  );
}
