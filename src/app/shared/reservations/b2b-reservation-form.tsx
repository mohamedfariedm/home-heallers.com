'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Controller,
  useForm,
  FormProvider,
  useFieldArray,
  type SubmitHandler,
  type FieldErrors,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PiPlusBold,
  PiTrashBold,
  PiXBold,
  PiBuildings,
  PiUser,
  PiCalendarBlank,
  PiCaretLeftBold,
  PiCheckCircle,
} from 'react-icons/pi';
import { ActionIcon } from 'rizzui';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import Spinner from '@/components/ui/spinner';
import { useModal } from '@/app/shared/modal-views/use-modal';
import ExistingPhoneAlert from '@/app/shared/customer-lookup/existing-phone-alert';
import AlternativePhonesField from '@/app/shared/customer-lookup/alternative-phones-field';
import {
  alternativePhonesPayload,
  initialAlternativePhones,
} from '@/utils/validators/alternative-phones.schema';
import { useCenters } from '@/framework/centers';
import { NATIONAL_ID_TYPE_OPTIONS } from '@/utils/national-id';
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
import { UiString } from '@/components/ui/ui-string';
import {
  ModalFormTabs,
  ModalFormTabPanel,
  ModalFormTabPanelCard,
  ModalFormTabsFooter,
  useTabStepGate,
  modalFormTabsClassName,
  type ModalFormTabItem,
} from '@/components/ui/modal-form-tabs';

type B2bTabId = 'contract' | 'patient' | 'sessions';

const B2B_TABS: {
  id: B2bTabId;
  label: string;
  icon: typeof PiBuildings;
}[] = [
  { id: 'contract', label: 'Contract', icon: PiBuildings },
  { id: 'patient', label: 'Patient', icon: PiUser },
  { id: 'sessions', label: 'Sessions', icon: PiCalendarBlank },
];

function tabHasErrors(
  tabId: B2bTabId,
  errors: FieldErrors<B2bReservationFormInput> | Record<string, unknown>
): boolean {
  const err = errors as Record<string, unknown>;
  switch (tabId) {
    case 'contract':
      return Boolean(err.center_id || err.service_id || err.doctor_id);
    case 'patient':
      return Boolean(
        err.patient_name ||
          err.patient_national_id ||
          err.patient_mobile ||
          err.alternative_phones
      );
    case 'sessions':
      return Boolean(
        err.dates ||
          err.address_city_id ||
          err.address_state_id ||
          err.address_text ||
          err.notes
      );
    default:
      return false;
  }
}

const selectClassName =
  'w-full rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#143087]/20';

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
  const submitLockRef = useRef(false);

  const [referralId, setReferralId] = useState<string | null>(null);
  const [priceBlockMessage, setPriceBlockMessage] = useState<string | null>(
    null
  );
  const [activeTab, setActiveTab] = useState(0);
  const stepGate = useTabStepGate({ enabled: true, tabs: B2B_TABS, tabHasErrors: tabHasErrors, activeTab, setActiveTab });

  const {
    register,
    control,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
    trigger: gateTrigger,
    clearErrors: gateClearErrors,
    control: gateControl,
  } = useForm<B2bReservationFormInput>({
    resolver: zodResolver(b2bReservationFormSchema),
    defaultValues: {
      center_id: '',
      service_id: '',
      doctor_id: '',
      patient_name: '',
      patient_national_id: '',
      patient_national_id_type: '',
      patient_mobile: '',
      alternative_phones: [],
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
  const patientMobile = watch('patient_mobile');
  const alternativePhones = watch('alternative_phones');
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
          'No contract price for this center and service category. Booking is blocked.'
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
    if (submitLockRef.current || isPending) return;
    if (!context?.price) {
      setPriceBlockMessage(
        t(
          'b2b_price_missing',
          'No contract price for this center and service category. Booking is blocked.'
        )
      );
      setActiveTab(0);
      return;
    }

    submitLockRef.current = true;
    try {
      const result = await createB2b({
        center_id: Number(data.center_id),
        service_id: Number(data.service_id),
        doctor_id: data.doctor_id ? Number(data.doctor_id) : undefined,
        patient: {
          name: data.patient_name,
          national_id: data.patient_national_id,
          national_id_type: data.patient_national_id_type || undefined,
          mobile: data.patient_mobile,
          ...alternativePhonesPayload(data.alternative_phones),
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
        result?.referral_id ?? result?.data?.referral_id ?? null;
      setReferralId(referral);
    } catch (err: any) {
      submitLockRef.current = false;
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        Object.entries(serverErrors).forEach(([field, msgs]) => {
          const message = Array.isArray(msgs) ? msgs[0] : msgs;
          if (!message) return;
          const mapped = field.startsWith('patient.')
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

  const onInvalid = (formErrors: FieldErrors<B2bReservationFormInput>) => {
    const tabIndex = B2B_TABS.findIndex((tab) =>
      tabHasErrors(tab.id, formErrors)
    );
    if (tabIndex >= 0) setActiveTab(tabIndex);
  };

  const goToTab = (index: number) => {
    setActiveTab(Math.max(0, Math.min(B2B_TABS.length - 1, index)));
  };

  if (referralId) {
    return (
      <div className="flex flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow">
              <PiCheckCircle className="h-5 w-5 text-white" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-gray-900">
                {t('b2b_booking_created', 'B2B booking created')}
              </h4>
              <p className="mt-0.5 text-xs text-gray-400">
                Contract reservation saved successfully
              </p>
            </div>
          </div>
          <ActionIcon
            size="sm"
            variant="outline"
            onClick={closeModal}
            className="rounded-lg border-gray-200 text-gray-500 hover:border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
          >
            <PiXBold className="h-4 w-4" />
          </ActionIcon>
        </div>
        <div className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
            <Text className="text-xs font-medium uppercase tracking-wide text-emerald-700">
              {t('referral_id', 'Referral ID')}
            </Text>
            <Text className="mt-2 text-xl font-bold text-gray-900">
              {referralId}
            </Text>
          </div>
          <Button
            onClick={closeModal}
            className="w-full bg-[#143087] hover:bg-[#0F2466]"
          >
            {t('close', 'Close')}
          </Button>
        </div>
      </div>
    );
  }

  const tabsWithErrors: ModalFormTabItem[] = B2B_TABS.map((tab) => ({
    ...tab,
    hasError: tabHasErrors(tab.id, errors),
  }));

  const submitDisabled = isPending || !!priceBlockMessage || !context?.price;

  return (
    <FormProvider {...({ control: gateControl, trigger: gateTrigger, clearErrors: gateClearErrors } as any)}>
    <form
      noValidate
      onSubmit={(event) => {
        if (activeTab !== B2B_TABS.length - 1) {
          event.preventDefault();
          return;
        }
        void handleSubmit(onSubmit, onInvalid)(event);
      }}
      className={modalFormTabsClassName}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
        <div className="flex items-center gap-3">
          {onBack ? (
            <ActionIcon
              size="sm"
              variant="outline"
              onClick={onBack}
              className="rounded-lg border-gray-200 text-gray-500 hover:border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
            >
              <PiCaretLeftBold className="h-4 w-4 rtl:rotate-180" />
            </ActionIcon>
          ) : null}
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] shadow">
            <PiBuildings className="h-5 w-5 text-white" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-gray-900">
              {t('b2b_create_title', 'Create B2B reservation')}
            </h4>
            <p className="mt-0.5 text-xs text-gray-400">
              Contract booking — fill each tab, save stays available
            </p>
          </div>
        </div>
        <ActionIcon
          size="sm"
          variant="outline"
          onClick={closeModal}
          className="rounded-lg border-gray-200 text-gray-500 hover:border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
        >
          <PiXBold className="h-4 w-4" />
        </ActionIcon>
      </div>

      <ModalFormTabs
        tabs={tabsWithErrors}
        activeTab={activeTab}
        onTabChange={setActiveTab}
 gate={stepGate}
      >
        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title="Contract details"
              description="B2B-ready center, service, and optional doctor"
            >
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t('center', 'Center')} *
                </label>
                <select
                  {...register('center_id')}
                  disabled={centersLoading}
                  className={selectClassName}
                >
                  <option value="">
                    {centersLoading
                      ? 'Loading...'
                      : 'Select B2B-ready center'}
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
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t('service', 'Service')} *
                </label>
                <select
                  {...register('service_id')}
                  disabled={servicesLoading}
                  className={selectClassName}
                >
                  <option value=""><UiString value="Select service" /></option>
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

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t('doctor', 'Doctor')} ({t('optional', 'optional')})
                </label>
                <select
                  {...register('doctor_id')}
                  disabled={doctorsLoading}
                  className={selectClassName}
                >
                  <option value="">—</option>
                  {doctors.map((d: any) => (
                    <option key={d.id} value={d.id}>
                      {resolveLocalizedName(d.name)}
                    </option>
                  ))}
                </select>
              </div>
            </ModalFormTabPanelCard>

            {(contextLoading || context || priceBlockMessage) && (
              <div
                className={`rounded-xl border p-4 text-sm ${
                  priceBlockMessage
                    ? 'border-red-200 bg-red-50 text-red-800'
                    : 'border-gray-200 bg-gray-50/80 text-gray-800'
                }`}
              >
                {contextLoading ? (
                  <div className="flex items-center gap-2">
                    <Spinner size="sm" /> Loading contract context…
                  </div>
                ) : priceBlockMessage ? (
                  <p>{priceBlockMessage}</p>
                ) : context?.price ? (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div>
                      <Text className="text-xs text-gray-500">Unit price</Text>
                      <Text className="font-semibold">
                        {context.price.unit_price}
                        {context.price.price_includes_vat ? ' (incl. VAT)' : ''}
                      </Text>
                    </div>
                    <div>
                      <Text className="text-xs text-gray-500">Discount %</Text>
                      <Text className="font-semibold">
                        {context.price.discount_pct}
                      </Text>
                    </div>
                    <div>
                      <Text className="text-xs text-gray-500">
                        Payment terms
                      </Text>
                      <Text className="font-semibold">
                        {context.center?.payment_terms_days ?? '—'} days
                      </Text>
                    </div>
                    <div>
                      <Text className="text-xs text-gray-500">
                        Session total ({sessionCount || 1}×)
                      </Text>
                      <Text className="font-semibold">
                        {localTotals?.total ??
                          context.session_unit?.total ??
                          '—'}
                      </Text>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </ModalFormTabPanel>

        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title="Patient"
              description="Beneficiary details for this contract booking"
              contentClassName="sm:grid-cols-1 md:grid-cols-3"
            >
              <Input
                label={`${t('patient_name', 'Name')} *`}
                {...register('patient_name')}
                error={errors.patient_name?.message}
              />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t('national_id_type', 'ID type')}
                </label>
                <select
                  {...register('patient_national_id_type')}
                  className="w-full rounded-lg border border-gray-300 p-2"
                >
                  <option value="">Infer from number</option>
                  {NATIONAL_ID_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label={`${t('national_id', 'National ID / Visa')} *`}
                {...register('patient_national_id')}
                error={errors.patient_national_id?.message}
              />
              <Input
                label={`${t('form_mobile')} *`}
                {...register('patient_mobile')}
                error={errors.patient_mobile?.message}
              />
              <ExistingPhoneAlert
                mobile={patientMobile}
                alternativePhones={alternativePhones}
              />
              <Controller
                name="alternative_phones"
                control={control}
                render={({ field }) => (
                  <AlternativePhonesField
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.alternative_phones}
                  />
                )}
              />
            </ModalFormTabPanelCard>
          </div>
        </ModalFormTabPanel>

        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title={t('sessions', 'Sessions')}
              description="Add one or more session dates and times"
              contentClassName="sm:grid-cols-1"
            >
              <div className="space-y-3">
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => append({ date: '', time: '' })}
                    className="border-gray-200 hover:border-[#143087]/40 hover:text-[#143087]"
                  >
                    <PiPlusBold className="me-1 h-4 w-4" />
                    Add session
                  </Button>
                </div>
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="grid grid-cols-[1fr_1fr_auto] items-start gap-2"
                  >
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
                        className={index === 0 ? 'mt-7' : 'mt-1'}
                        onClick={() => remove(index)}
                      >
                        <PiTrashBold className="h-4 w-4" />
                      </Button>
                    ) : (
                      <span />
                    )}
                  </div>
                ))}
                {typeof errors.dates?.message === 'string' ? (
                  <p className="text-sm text-red-500">
                    {errors.dates.message}
                  </p>
                ) : null}
              </div>
            </ModalFormTabPanelCard>

            <ModalFormTabPanelCard
              title={t('address', 'Address')}
              description="Optional visit location"
            >
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  City
                </label>
                <select
                  {...register('address_city_id')}
                  className={selectClassName}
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
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  State
                </label>
                <select
                  {...register('address_state_id')}
                  className={selectClassName}
                >
                  <option value="">—</option>
                  {states.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {resolveLocalizedName(s.name)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Textarea
                  label="Address"
                  {...register('address_text')}
                  rows={2}
                />
              </div>
              <div className="sm:col-span-2">
                <Textarea
                  label={t('notes', 'Notes')}
                  {...register('notes')}
                  rows={2}
                />
              </div>
            </ModalFormTabPanelCard>
          </div>
        </ModalFormTabPanel>
      </ModalFormTabs>

      <ModalFormTabsFooter
        activeTab={activeTab}
        tabCount={B2B_TABS.length}
        onPrev={() => goToTab(activeTab - 1)}
        onNext={() => goToTab(activeTab + 1)}
 gate={stepGate}
        onCancel={closeModal}
        isLoading={isPending}
        disabled={submitDisabled}
        submitLabel={t('create_b2b', 'Create B2B booking')}
      />
    </form>
    </FormProvider>
  );
}
