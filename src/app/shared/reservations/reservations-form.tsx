'use client';

import { UiString } from '@/components/ui/ui-string';
import {
  IDENTITY_TYPE_OPTIONS,
  normalizeIdentityNumber,
  statedIdentityType,
} from '@/utils/identity';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  useForm,
  FormProvider,
  type SubmitHandler,
  Controller,
  useWatch,
  type FieldErrors,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { useNationality } from '@/framework/nationality';
import {
  PiXBold,
  PiUser,
  PiCalendarBlank,
  PiCurrencyDollar,
  PiNotePencil,
  PiClock,
} from 'react-icons/pi';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ActionIcon } from 'rizzui';
import {
  ModalFormTabs,
  ModalFormTabPanel,
  ModalFormTabPanelCard,
  ModalFormTabsFooter,
  useTabStepGate,
  modalFormTabsClassName,
  type ModalFormTabItem,
} from '@/components/ui/modal-form-tabs';
import { useModal } from '../modal-views/use-modal';
import {
  useCreateReservation,
  useUpdateReservation,
} from '@/framework/reservations';
import { useServices } from '@/framework/services';
import LeadPhoneWarning from '@/app/shared/reservations/lead-phone-warning';
import { useDoctors } from '@/framework/doctors';
import PatientSelect from '@/app/shared/patients/patient-select';
import ExistingPhoneAlert from '@/app/shared/customer-lookup/existing-phone-alert';
import AlternativePhonesField from '@/app/shared/customer-lookup/alternative-phones-field';
import {
  alternativePhonesPayload,
  initialAlternativePhones,
} from '@/utils/validators/alternative-phones.schema';
import {
  type ReservationFormInput,
  reservationFormSchema,
} from '@/utils/validators/reservation-form-schema';
import Spinner from '@/components/ui/spinner';
import { useCategories } from '@/framework/categories';
import { usePermissions } from '@/context/PermissionsContext';
import { useTranslation } from 'react-i18next';
import { useCenters } from '@/framework/centers';
import { useCountries } from '@/framework/countrues';
import { useCities } from '@/framework/cities';
import { useStates } from '@/framework/states';
import { Badge } from '@/components/ui/badge';
import { CC_OPTIONS } from '@/app/shared/cc-options';
import { SOURCE_CAMPAIGN_OPTIONS } from '@/app/shared/source-campaign-options';
import {
  RESERVATION_STATUS_REASONS,
  formatStatusReasonLabel,
} from '@/config/dashboard-enums';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { isReservationLockedSource } from './reservation-source';
import {
  asRecordList,
  relationLabel,
  reservationRelation,
  reservationRelationId,
} from './reservation-relations';
import client from '@/framework/utils';

const timePeriods = [
  { id: 'morning', name: 'Morning' },
  { id: 'afternoon', name: 'Afternoon' },
  { id: 'evening', name: 'Evening' },
];

// Keep a stored non-standard period selectable so saving doesn't blank or change it.
const timePeriodOptions = (current?: string) =>
  current && !timePeriods.some((p) => p.id === current)
    ? [...timePeriods, { id: current, name: current }]
    : timePeriods;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const toFormDate = (d: any): string =>
  typeof d?.date === 'string' ? d.date.split('T')[0] : '';

const toFormTime = (d: any): string =>
  typeof d?.time === 'string'
    ? d.time.split('T')[1]?.substring(0, 5) || ''
    : (typeof d?.end_time === 'string'
        ? d.end_time.split('T')[1]?.substring(0, 5)
        : '') || '';

/** Session doctor only. Never fall back to the reservation doctor. */
const sessionDoctorId = (session: any): string => {
  const id = session?.doctor_id ?? session?.doctor?.id;
  if (id == null || id === '') return '';
  return String(id);
};

const toFormDateRow = (session: any) => ({
  id: session?.id != null ? Number(session.id) : undefined,
  date: toFormDate(session),
  time: toFormTime(session),
  time_period: session?.time_period || 'morning',
  doctor_id: sessionDoctorId(session),
  status: session?.status || 'pending',
});

const unwrapReservation = (response: any) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload[0];
  if (Array.isArray(payload?.data)) return payload.data[0];
  return payload?.data ?? payload;
};

function catalogMatch(list: any[], id: string, label: string) {
  if (id) {
    const byId = list.find((item) => String(item?.id) === id);
    if (byId) return byId;
  }
  if (!label) return null;
  return (
    list.find((item) => {
      const english = resolveLocalizedName(item?.name);
      const arabic = resolveLocalizedName(item?.name, 'ar');
      return english === label || arabic === label;
    }) ?? null
  );
}

function withSelectedRecord(list: any[], selected: any, selectedId: string) {
  if (!selectedId) return list;
  if (list.some((item) => String(item?.id) === selectedId)) return list;
  return [{ ...(selected ?? {}), id: selected?.id ?? selectedId }, ...list];
}

const firstErrorMessage = (
  errs: any,
  path: string[] = []
): { path: string; message: string } | null => {
  if (!errs || typeof errs !== 'object') return null;
  if (typeof errs.message === 'string' && errs.message) {
    return { path: path.join('.'), message: errs.message };
  }
  for (const key of Object.keys(errs)) {
    if (key === 'ref') continue;
    const found = firstErrorMessage(errs[key], [...path, key]);
    if (found) return found;
  }
  return null;
};

type ReservationTabId =
  | 'patient'
  | 'booking'
  | 'billing'
  | 'details'
  | 'sessions';

const RESERVATION_TABS: {
  id: ReservationTabId;
  label: string;
  icon: typeof PiUser;
}[] = [
  { id: 'patient', label: 'Patient', icon: PiUser },
  { id: 'booking', label: 'Booking', icon: PiCalendarBlank },
  { id: 'billing', label: 'Billing', icon: PiCurrencyDollar },
  { id: 'details', label: 'Details', icon: PiNotePencil },
  { id: 'sessions', label: 'Sessions', icon: PiClock },
];

const PATIENT_ERROR_KEYS = [
  'reservation_type',
  'patient_id',
  'patient_name',
  'patient_email',
  'patient_national_id',
  'patient_national_id_type',
  'patient_nationality_id',
  'patient_gender',
  'patient_country',
  'patient_mobile',
  'alternative_phones',
  'patient_city',
  'patient_state',
  'patient_date_of_birth',
];

const BOOKING_ERROR_KEYS = [
  'service_id',
  'doctor_id',
  'category_id',
  'address_country',
  'address_city',
  'address_state',
  'address_link',
];

const BILLING_ERROR_KEYS = [
  'sessions_count',
  'session_price',
  'sub_total',
  'fees',
  'fees_type',
  'remaining_payment',
  'total_amount',
  'transaction_reference',
  'customer_tier',
  'cc',
  'source_campaign',
  'center_id',
  'paid',
];

const DETAILS_ERROR_KEYS = [
  'status',
  'status_reason',
  'pain_location',
  'notes',
  'operation_notes',
  'rework',
];

function reservationTabHasErrors(
  tabId: ReservationTabId,
  errors: FieldErrors<ReservationFormInput> | Record<string, unknown>
): boolean {
  const has = (keys: string[]) =>
    keys.some((key) => Boolean((errors as Record<string, unknown>)?.[key]));

  switch (tabId) {
    case 'patient':
      return has(PATIENT_ERROR_KEYS);
    case 'booking':
      return has(BOOKING_ERROR_KEYS);
    case 'billing':
      return has(BILLING_ERROR_KEYS);
    case 'details':
      return has(DETAILS_ERROR_KEYS);
    case 'sessions':
      return Boolean((errors as Record<string, unknown>)?.dates);
    default:
      return false;
  }
}

// The API serialises stored (UTC) datetimes as ISO; the backend stores "Y-m-d H:i:s".
const toStoredDateTime = (iso?: string | null) =>
  typeof iso === 'string' ? iso.replace('T', ' ').slice(0, 19) : undefined;

const statusOptions = [
  { value: '1', en: 'Reviewing', ar: 'قيد المراجعة' },
  { value: '2', en: 'WaitConfirm', ar: 'في انتظار التأكيد' },
  { value: '3', en: 'Confirmed', ar: 'تم التأكيد' },
  { value: '4', en: 'Canceled', ar: 'تم الإلغاء' },
  { value: '5', en: 'Completed', ar: 'مكتمل' },
  { value: '6', en: 'Failed', ar: 'فشل' },
  { value: '7', en: 'Draft', ar: 'مسودة' },
  { value: '8', en: 'Pending Payment', ar: 'في انتظار الدفع' },
];

const dateStatusOptions = [
  { value: 'pending', en: 'Pending', ar: 'قيد الانتظار' },
  { value: 'confirmed', en: 'Confirmed', ar: 'تم التأكيد' },
  { value: 'completed', en: 'Completed', ar: 'مكتمل' },
  { value: 'cancelled', en: 'Cancelled', ar: 'تم الإلغاء' },
];

const genderOptions = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

const customerTierOptions = [
  { value: 'عادي', label: 'Normal (عادي)' },
  { value: 'فضي', label: 'Silver (فضي)' },
  { value: 'ذهبي', label: 'Gold (ذهبي)' },
  { value: 'VIP', label: 'VIP' },
];

/**
 * Safely extract a display name from either a plain string or a
 * double-nested name object: { ar: { ar: '...', en: '...' }, en: { ar: '...', en: '...' } }
 */
function getName(nameField: any): string {
  return resolveLocalizedName(nameField);
}

export default function CreateOrUpdateReservation({
  initValues,
  leadData,
  onSuccess,
}: {
  initValues?: any;
  leadData?: any;
  onSuccess?: () => void;
}) {
  const { t, i18n } = useTranslation('reservations');
  const optionLang = i18n.language === 'ar' ? 'ar' : 'en';
  const { permissions } = usePermissions();

  const [activeTab, setActiveTab] = useState(0);
  const stepGate = useTabStepGate({ enabled: !initValues, tabs: RESERVATION_TABS, tabHasErrors: reservationTabHasErrors, activeTab, setActiveTab });

  // ── Cascading location state ──────────────────────────────────
  const [selectedCountryId, setSelectedCountryId] = useState<number | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const submitLockRef = useRef(false);

  const { data: nationalities } = useNationality('');
  const { data: countriesData, isLoading: isCountriesLoading } = useCountries('');
  const { data: citiesData,    isLoading: isCitiesLoading }    = useCities('');
  const { data: statesData,    isLoading: isStatesLoading }    = useStates('');

  // Only show active records
  // Countries: status === "Published" | Cities & States: status === "1"
  const activeCountries = (countriesData?.data ?? []).filter(
    (c: any) => c.status === 'Published' || c.status === '1'
  );
  const activeCities = (citiesData?.data ?? []).filter(
    (c: any) => c.status === '1' || c.status === 'Published'
  );
  const activeStates = (statesData?.data ?? []).filter(
    (s: any) => s.status === '1' || s.status === 'Published'
  );

  // Relations are nested objects in the API:
  //   city.country.id  (NOT city.country_id)
  //   state.city.id    (NOT state.city_id)
  const filteredCities = selectedCountryId
    ? activeCities.filter((c: any) => c.country?.id === selectedCountryId)
    : activeCities;

  const filteredStates = selectedCityId
    ? activeStates.filter((s: any) => s.city?.id === selectedCityId)
    : activeStates;

  // Pre-populate cascade IDs when editing an existing reservation.
  // address.country is null in the API — use patient.country / patient.city instead.
  useEffect(() => {
    if (initValues?.patient?.country?.id) setSelectedCountryId(initValues.patient.country.id);
    if (initValues?.patient?.city?.id)    setSelectedCityId(initValues.patient.city.id);
  }, [initValues]);

  // Once cities load, resolve address_city name → city ID for state filtering.
  // city.name is a plain { ar, en } object (not double-nested).
  useEffect(() => {
    if (!citiesData?.data || selectedCityId) return;
    const cityName =
      resolveLocalizedName(initValues?.address?.city) ||
      resolveLocalizedName(initValues?.patient?.city?.name) ||
      '';
    if (!cityName) return;
    const match = activeCities.find(
      (c: any) => getName(c.name) === cityName
    );
    if (match) setSelectedCityId(match.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [citiesData]);
  // ─────────────────────────────────────────────────────────────

  const { mutate: createReservation, isPending: isCreating } =
    useCreateReservation();
  const { mutate: updateReservation, isPending: isUpdating } =
    useUpdateReservation();

  const { data: services, isLoading: isServicesLoading } = useServices('limit=1000');
  const { data: doctors, isLoading: isDoctorsLoading } = useDoctors('');
  const { data: categories, isLoading: isCategoriesLoading } =
    useCategories('limit=1000');
  const { data: centers, isLoading: isCentersLoading } = useCenters('');

  const { closeModal } = useModal();

  const guest = initValues?.guest_info ?? {};
  const isGuestReservation =
    initValues?.is_guest === 1 || !!initValues?.guest_info;
  const isExistingPatient = !!initValues?.patient?.id;
  
  // Use lead data to pre-populate fields when creating a new reservation
  const hasExistingReservations = leadData?.reservations && Array.isArray(leadData.reservations) && leadData.reservations.length > 0;
  const leadPatientId = leadData?.patient_id || leadData?.reservations?.[0]?.patient?.id;
  const shouldUseLeadData = !initValues && leadData;
  const feesTypeOptions = [
    { value: 'صفریة', label: 'صفریة' },
    { value: 'معافاة', label: 'معافاة' },
    { value: '15%', label: '15%' },
  ];

  // Snapshot of stored financials: the recalculation effects must not overwrite them
  // (e.g. drop VAT or discounts) until the user actually changes price or fees type.
  const initialSessionsCount = initValues?.sessions_count?.toString() || '1';
  const initialSubTotal = initValues?.sub_total?.toString() || '';
  const initialSessionPrice =
    initValues?.sub_total && initValues?.sessions_count
      ? (Number(initValues.sub_total) / Number(initValues.sessions_count)).toString()
      : '';
  // App bookings store VAT in `fees` with an empty `fees_type`.
  const initialFeesType =
    initValues?.fees_type || (Number(initValues?.fees) > 0 ? '15%' : 'صفریة');
  const {
    register,
    formState: { errors },
    handleSubmit,
    control,
    setValue,
    resetField,
    watch,
    getValues,
    trigger: gateTrigger,
    clearErrors: gateClearErrors,
    control: gateControl,
    setError,
  } = useForm<ReservationFormInput>({
    resolver: zodResolver(reservationFormSchema),

    defaultValues: {
      reservation_type: (isExistingPatient || hasExistingReservations) ? 'existing' : 'guest',
      paid: initValues?.paid !== undefined && initValues?.paid !== null ? Number(initValues.paid) : 0,
      source_campaign: initValues?.source_campaign || leadData?.source_campaign || '',
      reservation_source: initValues?.reservation_source || '',
      center_id: initValues?.center_id?.toString() || '',
      // 🧩 base IDs
      patient_id: initValues?.patient?.id?.toString() || leadPatientId?.toString() || '',
      doctor_id: initValues?.doctor?.id?.toString() || '',
      service_id: reservationRelationId(initValues, 'service'),
      category_id:
        reservationRelationId(initValues, 'category') ||
        reservationRelationId(initValues?.service, 'category'),
      sessions_count: initialSessionsCount,

      // 🧩 numbers and billing
      session_price: initialSessionPrice,
      sub_total: initialSubTotal,
      fees:
        initValues?.fees !== undefined && initValues?.fees !== null
          ? String(initValues.fees)
          : '0',
      fees_type: initialFeesType,
      remaining_payment: initValues?.remaining_payment?.toString() || '',
      total_amount: initValues?.total_amount?.toString() || '',
      transaction_reference:
        initValues?.transaction_reference &&
        ['تحويل بنكي', 'تيلر', 'كاش'].includes(initValues.transaction_reference)
          ? initValues.transaction_reference
          : undefined,

      // 🧩 common fields
      status: initValues?.status?.toString() || '2',
      status_reason: initValues?.status_reason || '',
      pain_location: initValues?.pain_location || '',
      notes: initValues?.notes || leadData?.notes || '',
      operation_notes: initValues?.operation_notes || '',
      cc: initValues?.cc || '',
      rework: initValues?.rework ?? 0,
      address_country:
        resolveLocalizedName(initValues?.address?.country) ||
        guest?.country ||
        guest?.nationality ||
        resolveLocalizedName(initValues?.patient?.country?.name) ||
        initValues?.address_country ||
        leadData?.country ||
        '',
      address_city:
        resolveLocalizedName(initValues?.address?.city) ||
        resolveLocalizedName(initValues?.patient?.city?.name) ||
        initValues?.guest_info?.city ||
        initValues?.address_city ||
        leadData?.city ||
        leadData?.address_1 ||
        '',
      address_state:
        resolveLocalizedName(initValues?.address?.state) ||
        resolveLocalizedName(initValues?.patient?.state?.name) ||
        initValues?.guest_info?.state ||
        initValues?.address_state ||
        leadData?.state ||
        '',
      address_link: initValues?.address?.link || initValues?.address_link || '',

      // 🧩 Lead-related fields
      lead_id: initValues?.lead_id || (shouldUseLeadData ? leadData?.id : undefined),
      name: initValues?.name || (shouldUseLeadData ? leadData?.name : undefined),

      patient_name:
        resolveLocalizedName(guest?.name) ||
        resolveLocalizedName(initValues?.patient?.name) ||
        (shouldUseLeadData ? leadData?.name : ''),
      patient_email: guest?.email || initValues?.patient?.email || '',
      patient_national_id:
        guest?.national_id || initValues?.patient?.national_id || '',
      patient_nationality_id: String(
        guest?.nationality_id ||
          initValues?.patient?.nationality?.id ||
          initValues?.patient?.nationality_id ||
          ''
      ),
      patient_national_id_type: statedIdentityType(
        guest?.national_id ? guest?.national_id_type : initValues?.patient?.national_id_type
      ),
      patient_gender: guest?.gender || initValues?.patient?.gender || (shouldUseLeadData ? leadData?.gender || 'male' : 'male'),
      patient_country:
        guest?.country ||
        guest?.nationality ||
        resolveLocalizedName(initValues?.patient?.country?.name) ||
        resolveLocalizedName(initValues?.address?.country) ||
        '',
      patient_mobile: guest?.mobile || initValues?.patient?.mobile || (shouldUseLeadData ? leadData?.mobile_phone || leadData?.booking_phone_number : ''),
      // A booking made from a lead starts with the lead's numbers.
      alternative_phones: initValues
        ? initialAlternativePhones(initValues)
        : leadData?.alternative_phones ?? [],
      patient_city:
        guest?.city ||
        resolveLocalizedName(initValues?.patient?.city?.name) ||
        '',
      patient_state: guest?.state || initValues?.patient?.state?.en || '',
      patient_date_of_birth:
        guest?.date_of_birth || initValues?.patient?.date_of_birth || '',

      // 🧩 nested dates handling - improved to handle both data structures
      dates: (initValues?.dates && Array.isArray(initValues.dates) && initValues.dates.length > 0)
        ? initValues.dates.map((d: any) => toFormDateRow(d))
        : [
        {
          date: '',
          time: '',
          time_period: 'morning',
          doctor_id: '',
          status: 'pending',
        },
      ],
    },
  });

  const reservationType = useWatch({ control, name: 'reservation_type' });
  const isGuestCreate = reservationType === 'guest' && !initValues;
  const watchDates = watch('dates');
  const watchPatientMobile = useWatch({ control, name: 'patient_mobile' });
  const watchPatientId = useWatch({ control, name: 'patient_id' });
  const watchAlternativePhones = useWatch({
    control,
    name: 'alternative_phones',
  });
  const watchSessionsCount = useWatch({ control, name: 'sessions_count' });
  const watchDoctorId = useWatch({ control, name: 'doctor_id' });
  const watchSessionPrice = useWatch({ control, name: 'session_price' });
  const watchSubTotal = useWatch({ control, name: 'sub_total' });
  const watchFeesType = useWatch({ control, name: 'fees_type' });
  const watchFees = useWatch({ control, name: 'fees' });
  const watchSourceCampaign = useWatch({ control, name: 'source_campaign' });
  const watchReservationSource = useWatch({ control, name: 'reservation_source' });
  const watchCustomerTier = useWatch({ control, name: 'customer_tier' as any });
  const watchStatus = useWatch({ control, name: 'status' });
  const watchStatusReason = useWatch({ control, name: 'status_reason' });
  const watchAddressCountry = useWatch({ control, name: 'address_country' });
  const isCancelOrFail =
    Number(watchStatus) === 4 || Number(watchStatus) === 6;

  useEffect(() => {
    if (selectedCountryId || !activeCountries.length) return;
    const countryName =
      watchAddressCountry ||
      getValues('patient_country') ||
      '';
    if (!countryName) return;
    const match = activeCountries.find(
      (c: any) =>
        getName(c.name) === countryName ||
        resolveLocalizedName(c.name, 'ar') === countryName
    );
    if (match) setSelectedCountryId(match.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countriesData, selectedCountryId, watchAddressCountry]);

  // Log validation errors whenever they change
  useEffect(() => {
    if (errors && Object.keys(errors).length > 0) {
      // eslint-disable-next-line no-console
      console.log('Reservation Form Errors:', errors);
    }
  }, [errors]);

  const onInvalid = (formErrors: any) => {
    // eslint-disable-next-line no-console
    console.log('Reservation Form Submit Errors:', formErrors);
    const tabIndex = RESERVATION_TABS.findIndex((tab) =>
      reservationTabHasErrors(tab.id, formErrors)
    );
    if (tabIndex >= 0) setActiveTab(tabIndex);
    const first = firstErrorMessage(formErrors);
    toast.error(
      first
        ? t('form_not_saved_field', { path: first.path, message: first.message })
        : t('form_not_saved')
    );
  };

  const goToTab = (index: number) => {
    setActiveTab(Math.max(0, Math.min(RESERVATION_TABS.length - 1, index)));
  };

  // Not memoised: clearErrors (step gating) mutates `errors` in place, so its identity can stay the same.
  const tabsWithErrors: ModalFormTabItem[] = RESERVATION_TABS.map((tab) => ({
    ...tab,
    label: t(`form_tab_${tab.id}`),
    hasError: reservationTabHasErrors(tab.id, errors),
  }));

  // Pretty badge (same mapping as table) for live preview
  function CustomerTierBadge({ value }: { value?: string }) {
    const v = (value || '').trim();
    if (!v) return null;
    let colorClasses =
      'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-800 border border-gray-200 ring-1 ring-gray-100 shadow-sm';
    let symbol = '🙂';
    if (v === 'فضي') {
      colorClasses =
        'bg-gradient-to-r from-slate-50 to-zinc-100 text-slate-800 border border-slate-200 ring-1 ring-slate-100 shadow-sm';
      symbol = '🥈';
    } else if (v === 'ذهبي') {
      colorClasses =
        'bg-gradient-to-r from-amber-50 to-yellow-100 text-amber-900 border border-amber-200 ring-1 ring-amber-100 shadow-sm';
      symbol = '🥇';
    } else if (v === 'VIP') {
      colorClasses =
        'bg-gradient-to-r from-fuchsia-50 to-purple-100 text-purple-900 border border-purple-200 ring-1 ring-purple-100 shadow-sm';
      symbol = '👑';
    }
    return (
      <Badge
        variant="outline"
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ${colorClasses}`}
      >
        <span aria-hidden>{symbol}</span>
        <span>{v}</span>
      </Badge>
    );
  }

  // Reset irrelevant fields on switch
  useEffect(() => {
    if (reservationType === 'guest') {
      resetField('patient_id', { defaultValue: '' });
    } else if (reservationType === 'existing') {
      resetField('patient_name', { defaultValue: '' });
      resetField('patient_email', { defaultValue: '' });
      resetField('patient_national_id', { defaultValue: '' });
      resetField('patient_national_id_type', { defaultValue: '' });
      resetField('patient_nationality_id', { defaultValue: '' });
      resetField('patient_gender', { defaultValue: 'male' });
      resetField('patient_country', { defaultValue: '' });
      resetField('patient_mobile', { defaultValue: '' });
      resetField('patient_city', { defaultValue: '' });
      resetField('patient_state', { defaultValue: '' });
      resetField('patient_date_of_birth', { defaultValue: '' });
    }
  }, [reservationType, resetField]);

  // 🔁 sync number of date blocks
  const prevSessionsCountRef = useRef<string | undefined>();
  useEffect(() => {
    const sessionCount = Number(watchSessionsCount) || 1;
    if (watchSessionsCount !== prevSessionsCountRef.current) {
      prevSessionsCountRef.current = watchSessionsCount;
      const currentDates = getValues('dates') || [];
      const newDates = Array.from({ length: sessionCount }, (_, i) => ({
        id: currentDates[i]?.id,
        date: currentDates[i]?.date || '',
        time: currentDates[i]?.time || '',
        time_period: currentDates[i]?.time_period || 'morning',
        doctor_id: currentDates[i]?.doctor_id || '',
        status: currentDates[i]?.status || 'pending',
      }));
      setValue('dates', newDates, { shouldValidate: true });
    }
  }, [watchSessionsCount, setValue, getValues]);

  const prevDoctorIdRef = useRef<string | undefined>();
  const reservationDoctorReadyRef = useRef(false);
  useEffect(() => {
    // The first value is the reservation doctor from the loaded record.
    // Do not copy it onto session rows — each session keeps its own doctor.
    if (!reservationDoctorReadyRef.current) {
      reservationDoctorReadyRef.current = true;
      prevDoctorIdRef.current = watchDoctorId;
      return;
    }
    if (!watchDoctorId || watchDoctorId === prevDoctorIdRef.current) {
      prevDoctorIdRef.current = watchDoctorId;
      return;
    }
    prevDoctorIdRef.current = watchDoctorId;
    const currentDates = getValues('dates') || [];
    if (currentDates.length === 0) return;
    const updatedDates = currentDates.map((date: any) =>
      date?.doctor_id ? date : { ...date, doctor_id: watchDoctorId }
    );
    setValue('dates', updatedDates, { shouldValidate: false });
  }, [watchDoctorId, setValue, getValues]);

  const [loadedService, setLoadedService] = useState<any>(
    reservationRelation(initValues, 'service')
  );
  const [loadedCategory, setLoadedCategory] = useState<any>(
    reservationRelation(initValues, 'category') ??
      reservationRelation(initValues?.service, 'category')
  );
  const loadedSessionDoctorsRef = useRef(
    (initValues?.dates || [])
      .map((session: any) => `${session?.id ?? ''}:${sessionDoctorId(session)}`)
      .join('|')
  );
  useEffect(() => {
    if (!initValues?.id) return;
    let cancelled = false;
    client.reservations
      .findOne(initValues.id)
      .then((response: any) => {
        if (cancelled) return;
        const reservation = unwrapReservation(response);
        if (!reservation) return;
        const serviceRecord = reservationRelation(reservation, 'service');
        if (serviceRecord) setLoadedService(serviceRecord);
        const categoryRecord =
          reservationRelation(reservation, 'category') ??
          reservationRelation(reservation.service, 'category');
        if (categoryRecord) setLoadedCategory(categoryRecord);
        const serviceId = reservationRelationId(reservation, 'service');
        const categoryId =
          reservationRelationId(reservation, 'category') ||
          reservationRelationId(reservation.service, 'category');
        const currentServiceId = getValues('service_id');
        if (
          serviceId &&
          (!currentServiceId || currentServiceId === reservationRelationId(initValues, 'service'))
        ) {
          setValue('service_id', serviceId, { shouldValidate: false });
        }
        const currentCategoryId = getValues('category_id');
        const initialCategoryId =
          reservationRelationId(initValues, 'category') ||
          reservationRelationId(initValues?.service, 'category');
        if (
          categoryId &&
          (!currentCategoryId || currentCategoryId === initialCategoryId)
        ) {
          setValue('category_id', categoryId, { shouldValidate: false });
        }
        if (!Array.isArray(reservation?.dates) || reservation.dates.length === 0) return;
        const current = getValues('dates') || [];
        const currentKey = current
          .map((session: any) => `${session?.id ?? ''}:${session?.doctor_id || ''}`)
          .join('|');
        if (currentKey !== loadedSessionDoctorsRef.current) return;
        const nextDates = reservation.dates.map((session: any) => toFormDateRow(session));
        loadedSessionDoctorsRef.current = nextDates
          .map((session: any) => `${session?.id ?? ''}:${session?.doctor_id || ''}`)
          .join('|');
        setValue('dates', nextDates, { shouldValidate: false });
      })
      .catch(() => {
        // The list row already filled the form; a failed refresh keeps that.
      });
    return () => {
      cancelled = true;
    };
  }, [initValues?.id, setValue, getValues]);

  // The list row sometimes only has an id or a name. Match it to the catalog
  // so the Service and Category selects show the saved values.
  useEffect(() => {
    const serviceList = asRecordList(services?.data ?? services);
    const categoryList = asRecordList(categories?.data ?? categories);
    const serviceLabel = relationLabel(reservationRelation(initValues, 'service'));
    const categoryLabel =
      relationLabel(reservationRelation(initValues, 'category')) ||
      relationLabel(reservationRelation(initValues?.service, 'category'));

    const currentServiceId = getValues('service_id');
    const serviceMatch = catalogMatch(
      serviceList,
      currentServiceId || reservationRelationId(initValues, 'service'),
      serviceLabel
    );
    if (serviceMatch) {
      setLoadedService(serviceMatch);
      if (!currentServiceId) {
        setValue('service_id', String(serviceMatch.id), { shouldValidate: false });
      }
    }

    const currentCategoryId = getValues('category_id');
    const categoryFromService =
      serviceMatch?.category_id ?? serviceMatch?.category?.id ?? '';
    const categoryMatch = catalogMatch(
      categoryList,
      currentCategoryId ||
        reservationRelationId(initValues, 'category') ||
        reservationRelationId(initValues?.service, 'category') ||
        (categoryFromService ? String(categoryFromService) : ''),
      categoryLabel || relationLabel(serviceMatch?.category)
    );
    if (categoryMatch) {
      setLoadedCategory(categoryMatch);
      if (!currentCategoryId) {
        setValue('category_id', String(categoryMatch.id), { shouldValidate: false });
      }
    }
  }, [services, categories, initValues, getValues, setValue]);

  // Clear center_id when source_campaign changes away from "center"
  const prevSourceCampaignRef = useRef<string | undefined>();
  useEffect(() => {
    if (watchSourceCampaign !== prevSourceCampaignRef.current) {
      prevSourceCampaignRef.current = watchSourceCampaign;
      if (watchSourceCampaign !== 'center') {
        setValue('center_id', '', { shouldValidate: false });
      }
    }
  }, [watchSourceCampaign, setValue]);

  // Calculate sub_total from session_price * sessions_count
  useEffect(() => {
    const sessionPrice = Number(watchSessionPrice) || 0;
    const sessions = Number(watchSessionsCount) || 1;

    const unchanged =
      initValues &&
      sessionPrice === Number(initialSessionPrice) &&
      sessions === Number(initialSessionsCount);
    if (unchanged) return;

    if (sessionPrice > 0 && sessions > 0) {
      const calculatedSubTotal = round2(sessionPrice * sessions);
      setValue('sub_total', calculatedSubTotal.toString(), { shouldValidate: false });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchSessionPrice, watchSessionsCount, setValue]);

  useEffect(() => {
    const sub = Number(watchSubTotal) || 0;

    const unchanged =
      initValues &&
      watchFeesType === initialFeesType &&
      sub === Number(initialSubTotal);
    if (unchanged) return;

    const paymentDiscount = Number(initValues?.payment_discount ?? 0) || 0;
    const afterPaymentDiscount = Math.max(0, round2(sub - paymentDiscount));
    const coupon = initValues?.coupon as
      | { type?: string; value?: number }
      | undefined;
    let couponDiscount = 0;
    if (coupon?.type === 'percent') {
      couponDiscount = round2(afterPaymentDiscount * (Number(coupon.value) || 0) / 100);
    } else if (coupon?.type === 'fixed') {
      couponDiscount = Math.min(afterPaymentDiscount, Number(coupon.value) || 0);
    }
    const taxable = Math.max(0, round2(afterPaymentDiscount - couponDiscount));

    let calculatedFees = 0;

    if (watchFeesType === 'صفریة' || watchFeesType === 'معافاة') {
      calculatedFees = 0;
    } else if (watchFeesType === '15%') {
      calculatedFees = round2(taxable * 0.15);
    }

    setValue('fees', calculatedFees.toString(), { shouldValidate: false });
    setValue('total_amount', round2(taxable + calculatedFees).toString(), {
      shouldValidate: false,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchFeesType, watchSubTotal, setValue]);

  useEffect(() => {
    if (initValues?.patient?.id) {
      setValue('patient_id', initValues.patient.id.toString());
    }
  }, [initValues?.patient?.id, setValue]);

  // Initialize default customer tier (falls back to 'عادي')
  useEffect(() => {
    const initialTier =
      (initValues && initValues.customer_tier) ? initValues.customer_tier : 'عادي';
    setValue('customer_tier' as any, initialTier, { shouldValidate: false });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initValues]);

  const applyStatusToAllDates = (status: string) => {
    if (!watchDates || watchDates.length === 0) return;
    const updatedDates = watchDates.map((date: any) => ({
      ...date,
      status,
    }));
    setValue('dates', updatedDates, { shouldValidate: false });
  };

  const applyDoctorToAllDates = (doctorId: string) => {
    if (!watchDates || watchDates.length === 0) return;
    const updatedDates = watchDates.map((date: any) => ({
      ...date,
      doctor_id: doctorId,
    }));
    setValue('dates', updatedDates, { shouldValidate: false });
  };

  const onSubmit: SubmitHandler<ReservationFormInput> = (data) => {
    if (submitLockRef.current || isCreating || isUpdating) return;

    // A new patient saved without a nationality becomes Saudi, so no VAT would be charged.
    if (
      isGuestCreate &&
      data.patient_national_id_type &&
      !data.patient_nationality_id
    ) {
      const error = {
        type: 'required',
        message: "Choose the patient's nationality for this ID type",
      };
      setError('patient_nationality_id', error);
      onInvalid({ patient_nationality_id: error });
      return;
    }
    submitLockRef.current = true;

    const requestBody = {
      service_id: data.service_id ? Number(data.service_id) : undefined,
      category_id: data.category_id ? Number(data.category_id) : undefined,
      doctor_id: data.doctor_id ? Number(data.doctor_id) : undefined,
      sessions_count: data.sessions_count
        ? Number(data.sessions_count)
        : undefined,
      session_price: data.session_price ? Number(data.session_price) : undefined,
      sub_total: data.sub_total ? Number(data.sub_total) : undefined,
      fees: data.fees ? Number(data.fees) : undefined,
      fees_type: data.fees_type,
      remaining_payment: data.remaining_payment
        ? Number(data.remaining_payment)
        : undefined,
      total_amount: data.total_amount ? Number(data.total_amount) : undefined,
      transaction_reference: isReservationLockedSource({
        reservation_source: data.reservation_source,
      })
        ? initValues?.transaction_reference
        : data.transaction_reference,
      customer_tier: (data as any)?.customer_tier || 'عادي',
      status: data.status ? Number(data.status) : undefined,
      ...(Number(data.status) === 4 || Number(data.status) === 6
        ? { status_reason: data.status_reason || undefined }
        : {}),
      pain_location: data.pain_location,
      notes: data.notes,
      operation_notes: data.operation_notes,
      rework: Number(data.rework ?? 0),
      ...(data.cc ? { cc: data.cc } : {}),
      address_country: data.address_country,
      address_city: data.address_city,
      address_state: data.address_state,
      ...(data.address_link?.trim()
        ? { address_link: data.address_link.trim() }
        : {}),
      paid: data.paid !== undefined && data.paid !== null ? Number(data.paid) : 0,
      source_campaign: data.source_campaign,
      center_id: data.center_id ? Number(data.center_id) : undefined,
      dates: (data.dates && Array.isArray(data.dates) && data.dates.length > 0)
        ? data.dates.map((date: any, i: number) => {
            // Without start/end the backend rebuilds both from date+time, collapsing the slot's end time.
            const original =
              initValues?.dates?.find((session: any) => session?.id != null && session.id === date?.id) ??
              initValues?.dates?.[i];
            const slotUnchanged =
              original?.start_time &&
              (date?.date || '') === toFormDate(original) &&
              (date?.time || '') === toFormTime(original);
            const selectedDoctorId = date?.doctor_id ? Number(date.doctor_id) : undefined;
            const existingDoctorId = sessionDoctorId(original);
            // An empty select must not clear a doctor the session already has.
            const doctorId =
              selectedDoctorId ??
              (existingDoctorId ? Number(existingDoctorId) : undefined);

            return {
              ...(date?.id != null ? { id: Number(date.id) } : original?.id != null ? { id: Number(original.id) } : {}),
              date: date?.date || '',
              time: date?.time || '',
              time_period: date?.time_period || 'morning',
              ...(doctorId != null && !Number.isNaN(doctorId) ? { doctor_id: doctorId } : {}),
              status: date?.status || undefined,
              ...(slotUnchanged
                ? {
                    start_time: toStoredDateTime(original.start_time),
                    end_time: toStoredDateTime(original.end_time ?? original.start_time),
                  }
                : {}),
            };
          })
        : [],

      // Include lead_id and name if available
      ...(data.lead_id ? { lead_id: Number(data.lead_id) } : {}),
      ...(data.name ? { name: data.name } : {}),
      ...alternativePhonesPayload(data.alternative_phones),

      ...(data.reservation_type === 'guest'
        ? {
            patient_name: data.patient_name,
            patient_email: data.patient_email,
            patient_national_id: normalizeIdentityNumber(data.patient_national_id),
            patient_national_id_type: data.patient_national_id_type || null,
            nationality_id: Number(data.patient_nationality_id) || undefined,
            patient_gender: data.patient_gender,
            patient_country: data.patient_country || data.address_country,
            patient_mobile: data.patient_mobile,
            patient_city: data.address_city,
            patient_state: data.address_state,
            patient_date_of_birth: data.patient_date_of_birth,
          }
        : {
            patient_id: data.patient_id ? Number(data.patient_id) : undefined,
          }),
    };

    try {
      if (initValues?.id) {
        updateReservation(
          { reservation_id: initValues.id, ...requestBody },
          {
            onSuccess: (response: any) => {
              const reservation = unwrapReservation(response);
              if (Array.isArray(reservation?.dates) && reservation.dates.length > 0) {
                setValue(
                  'dates',
                  reservation.dates.map((session: any) => toFormDateRow(session)),
                  { shouldValidate: false }
                );
              }
              if (onSuccess) {
                onSuccess();
              } else {
                closeModal();
              }
            },
            onError: (error) => {
              submitLockRef.current = false;
              console.error('Error updating reservation:', error);
            },
          }
        );
      } else {
        createReservation(requestBody, {
          onSuccess: () => {
            if (onSuccess) {
              onSuccess();
            } else {
              closeModal();
            }
          },
          onError: (error) => {
            submitLockRef.current = false;
            console.error('Error creating reservation:', error);
          },
        });
      }
    } catch (error) {
      submitLockRef.current = false;
      console.error('Error submitting reservation form:', error);
    }
  };

  // ✅ Detect if current user is an invoices assistant
  const isInvoicesAssistant = permissions?.includes('invoices_assistant');

  // ✅ Determine if editing is allowed
  const initialStatus = initValues?.status?.toString();
  const initialDates = initValues?.dates || [];

  const canEdit =
    !isInvoicesAssistant ||
    initialStatus === '4' ||
    initialDates.some((d: any) => d?.status === 'cancelled');

  const isLockedSource = isReservationLockedSource({
    reservation_source: watchReservationSource || initValues?.reservation_source,
  });

  const inputProps = { disabled: !canEdit };

  return isServicesLoading ||
    isDoctorsLoading ||
    isCategoriesLoading ||
    isCentersLoading ? (
    <div className="flex h-64 items-center justify-center">
      <Spinner size="lg" />
    </div>
  ) : (
    <FormProvider {...({ control: gateControl, trigger: gateTrigger, clearErrors: gateClearErrors } as any)}>
    <form
      noValidate
      onSubmit={(event) => {
        if (!initValues && activeTab !== RESERVATION_TABS.length - 1) {
          event.preventDefault();
          return;
        }
        void handleSubmit(onSubmit as any, onInvalid)(event);
      }}
      className={modalFormTabsClassName}
    >
      <input type="hidden" {...register('reservation_source')} />

      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] shadow">
            <PiCalendarBlank className="h-5 w-5 text-white" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-gray-900">
              {initValues ? t('form_update_title') : t('form_create_title')}
            </h4>
            <p className="mt-0.5 text-xs text-gray-400">
              {t('form_subtitle')}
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
        {/* ── Patient ── */}
        <ModalFormTabPanel>
          <div className="space-y-5">
            {!initValues && !hasExistingReservations && (
              <ModalFormTabPanelCard
                title={t('form_type_title')}
                description={t('form_type_description')}
                contentClassName="sm:grid-cols-1"
              >
                <Controller
                  name="reservation_type"
                  control={control}
                  render={({ field: { value, onChange } }) => (
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          value="guest"
                          checked={value === 'guest'}
                          onChange={() => onChange('guest')}
                          className="h-4 w-4"
                        />
                        <span className="text-sm">{t('form_type_guest')}</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          value="existing"
                          checked={value === 'existing'}
                          onChange={() => onChange('existing')}
                          className="h-4 w-4"
                        />
                        <span className="text-sm">{t('form_type_existing')}</span>
                      </label>
                    </div>
                  )}
                />
              </ModalFormTabPanelCard>
            )}

            {reservationType === 'guest' ? (
              <ModalFormTabPanelCard
                key="guest"
                title={t('form_guest_title')}
                description={t('form_guest_description')}
              >
                <Input
                  label={`${t('form_patient_name')}${isGuestCreate ? ' *' : ''}`}
                  {...inputProps}
                  placeholder="e.g., أحمد محمد"
                  {...register('patient_name', {
                    required: isGuestCreate ? 'Patient Name is required' : false,
                  })}
                  error={errors.patient_name?.message}
                />
                <Input
                  label={`${t('form_patient_email')}${reservationType === 'guest' ? ' *' : ''}`}
                  type="email"
                  {...inputProps}
                  placeholder="e.g., ah1med@example.com"
                  {...register('patient_email', {
                    required:
                      reservationType === 'guest'
                        ? 'Patient Email is required'
                        : false,
                    validate: (val) => {
                      if (reservationType !== 'guest' || !val) return true;
                      return /\S+@\S+\.\S+/.test(val) || 'Enter a valid email';
                    },
                  })}
                  error={errors.patient_email?.message}
                />
                <div>
                  <label className="text-sm text-gray-700"><UiString value="ID type" /></label>
                  <select
                    {...inputProps}
                    {...register('patient_national_id_type')}
                    className="w-full rounded-lg border border-gray-300 p-2"
                  >
                    {IDENTITY_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        <UiString value={option.label} />
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  label={`${t('form_national_id')}${isGuestCreate ? ' *' : ''}`}
                  {...inputProps}
                  placeholder="e.g., 12134567890"
                  {...register('patient_national_id', {
                    required: isGuestCreate ? 'National ID is required' : false,
                  })}
                  error={errors.patient_national_id?.message}
                />
                <div>
                  <label className="text-sm text-gray-700"><UiString value="Nationality" /></label>
                  <select
                    {...inputProps}
                    {...register('patient_nationality_id')}
                    className="w-full rounded-lg border border-gray-300 p-2"
                  >
                    <option value=""><UiString value="Select Nationality" /></option>
                    {(nationalities as any)?.data?.map((nationality: any) => (
                      <option key={nationality.id} value={nationality.id}>
                        {resolveLocalizedName(nationality.name)}
                      </option>
                    ))}
                  </select>
                  {errors.patient_nationality_id && (
                    <p className="text-sm text-red-500">
                      <UiString value={errors.patient_nationality_id.message ?? ''} />
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-sm text-gray-700">{t('form_gender')}</label>
                  <select
                    {...inputProps}
                    {...register('patient_gender')}
                    className="w-full rounded-lg border border-gray-300 p-2"
                  >
                    {genderOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.value === 'male'
                          ? t('form_gender_male')
                          : t('form_gender_female')}
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  {...inputProps}
                  label={`${t('form_mobile')}${isGuestCreate ? ' *' : ''}`}
                  placeholder="e.g., 05101234567"
                  {...register('patient_mobile', {
                    required: isGuestCreate ? 'Mobile is required' : false,
                  })}
                  error={errors.patient_mobile?.message}
                />
                <LeadPhoneWarning phone={watchPatientMobile} />
                {!initValues ? (
                  <ExistingPhoneAlert
                    mobile={watchPatientMobile || ''}
                    alternativePhones={watchAlternativePhones}
                    exceptLeadId={leadData?.id}
                  />
                ) : null}
                <Input
                  {...inputProps}
                  label={`${t('form_date_of_birth')}${isGuestCreate ? ' *' : ''}`}
                  type="date"
                  {...register('patient_date_of_birth', {
                    required: isGuestCreate ? 'Date of Birth is required' : false,
                  })}
                  error={errors.patient_date_of_birth?.message}
                />
                <div>
                  <label className="text-sm text-gray-700">
                    {t('form_country')} <span className="text-red-500">*</span>
                  </label>
                  <Controller
                    name="patient_country"
                    control={control}
                    render={({ field: { value, onChange } }) => (
                      <select
                        {...inputProps}
                        value={value || ''}
                        onChange={(e) => {
                          const opt = e.target.options[e.target.selectedIndex];
                          onChange(e.target.value);
                          setValue('address_country', e.target.value, {
                            shouldValidate: true,
                          });
                          setSelectedCountryId(
                            opt.dataset.id ? Number(opt.dataset.id) : null
                          );
                          setValue('address_city', '');
                          setValue('address_state', '');
                          setSelectedCityId(null);
                        }}
                        disabled={isCountriesLoading || !canEdit}
                        className="w-full rounded-lg border border-gray-300 p-2"
                      >
                        <option value="">
                          {isCountriesLoading
                            ? t('form_loading_countries')
                            : t('form_select_country')}
                        </option>
                        {value &&
                        !activeCountries.some(
                          (country: any) => getName(country.name) === value
                        ) ? (
                          <option value={value}>{value}</option>
                        ) : null}
                        {activeCountries.map((country: any) => {
                          const label = getName(country.name);
                          return (
                            <option
                              key={country.id}
                              value={label}
                              data-id={country.id}
                            >
                              {label}
                            </option>
                          );
                        })}
                      </select>
                    )}
                  />
                  {errors.patient_country && (
                    <p className="text-sm text-red-500">
                      {errors.patient_country.message}
                    </p>
                  )}
                </div>
              </ModalFormTabPanelCard>
            ) : (
              <ModalFormTabPanelCard
                key="existing"
                title={t('form_existing_title')}
                description={t('form_existing_description')}
                contentClassName="sm:grid-cols-1"
              >
                <div>
                  <label className="mb-1.5 block text-sm text-gray-700">
                    {t('form_select_existing_patient')}
                  </label>
                  <Controller
                    name="patient_id"
                    control={control}
                    render={({ field }) => (
                      <PatientSelect
                        value={field.value || ''}
                        onChange={field.onChange}
                        disabled={!canEdit}
                        initialPatient={initValues?.patient}
                        error={errors.patient_id?.message}
                      />
                    )}
                  />
                </div>
                {!initValues ? (
                  <ExistingPhoneAlert
                    clientId={watchPatientId ? String(watchPatientId) : undefined}
                    alternativePhones={watchAlternativePhones}
                    exceptLeadId={leadData?.id}
                  />
                ) : null}
              </ModalFormTabPanelCard>
            )}

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <Controller
                name="alternative_phones"
                control={control}
                render={({ field }) => (
                  <AlternativePhonesField
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.alternative_phones}
                    disabled={!canEdit}
                  />
                )}
              />
            </div>
          </div>
        </ModalFormTabPanel>

        {/* ── Booking ── */}
        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title={t('form_service_title')}
              description={t('form_service_description')}
            >
              <div>
                <label className="text-sm text-gray-700">{t('form_service')}</label>
                <select
                  {...register('service_id')}
                  className="w-full rounded-lg border border-gray-300 p-2"
                  disabled={isServicesLoading || !canEdit}
                >
                  <option value="">
                    {isServicesLoading ? t('form_loading_services') : t('form_select_service')}
                  </option>
                  {withSelectedRecord(
                    asRecordList(services?.data ?? services),
                    loadedService,
                    watch('service_id')
                  ).map((service: any) => (
                    <option key={service.id} value={String(service.id)}>
                      {resolveLocalizedName(service.name) ||
                        `Service #${service.id}`}
                    </option>
                  ))}
                </select>
                {errors.service_id && (
                  <p className="text-sm text-red-500">
                    {errors.service_id.message}
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm text-gray-700">{t('form_doctor')}</label>
                <select
                  {...register('doctor_id')}
                  className="w-full rounded-lg border border-gray-300 p-2"
                  disabled={isDoctorsLoading || !canEdit}
                >
                  <option value="">
                    {isDoctorsLoading ? t('form_loading_doctors') : t('form_select_doctor')}
                  </option>
                  {doctors?.data?.map((doctor: any) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.name?.en}
                    </option>
                  ))}
                </select>
                {errors.doctor_id && (
                  <p className="text-sm text-red-500">
                    {errors.doctor_id.message}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm text-gray-700">{t('form_category')}</label>
                <select
                  {...inputProps}
                  {...register('category_id')}
                  className="w-full rounded-lg border border-gray-300 p-2"
                >
                  <option value="">
                    {isCategoriesLoading
                      ? t('form_loading_categories')
                      : t('form_select_category')}
                  </option>
                  {withSelectedRecord(
                    asRecordList(categories?.data ?? categories),
                    loadedCategory,
                    watch('category_id')
                  ).map((category: any) => (
                    <option key={category.id} value={String(category.id)}>
                      {resolveLocalizedName(category.name) ||
                        `Category #${category.id}`}
                    </option>
                  ))}
                </select>
                {errors.category_id && (
                  <p className="text-sm text-red-500">
                    {errors.category_id.message}
                  </p>
                )}
              </div>
            </ModalFormTabPanelCard>

            <ModalFormTabPanelCard
              title={t('form_address_title')}
              description={t('form_address_description')}
            >
              <div>
                <label className="text-sm text-gray-700">
                  {t('form_country')} <span className="text-red-500">*</span>
                </label>
                <Controller
                  name="address_country"
                  control={control}
                  render={({ field: { value, onChange } }) => (
                    <select
                      {...inputProps}
                      value={value || ''}
                      onChange={(e) => {
                        const opt = e.target.options[e.target.selectedIndex];
                        onChange(e.target.value);
                        if (reservationType === 'guest') {
                          setValue('patient_country', e.target.value, {
                            shouldValidate: true,
                          });
                        }
                        setSelectedCountryId(
                          opt.dataset.id ? Number(opt.dataset.id) : null
                        );
                        setValue('address_city', '');
                        setValue('address_state', '');
                        setSelectedCityId(null);
                      }}
                      disabled={isCountriesLoading || !canEdit}
                      className="w-full rounded-lg border border-gray-300 p-2"
                    >
                      <option value="">
                        {isCountriesLoading
                          ? t('form_loading_countries')
                          : t('form_select_country')}
                      </option>
                      {value &&
                      !activeCountries.some(
                        (country: any) => getName(country.name) === value
                      ) ? (
                        <option value={value}>{value}</option>
                      ) : null}
                      {activeCountries.map((country: any) => {
                        const label = getName(country.name);
                        return (
                          <option
                            key={country.id}
                            value={label}
                            data-id={country.id}
                          >
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  )}
                />
                {errors.address_country && (
                  <p className="text-sm text-red-500">
                    {errors.address_country.message}
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm text-gray-700">{t('form_city')}</label>
                <Controller
                  name="address_city"
                  control={control}
                  render={({ field: { value, onChange } }) => (
                    <select
                      {...inputProps}
                      value={value || ''}
                      onChange={(e) => {
                        const opt = e.target.options[e.target.selectedIndex];
                        onChange(e.target.value);
                        setSelectedCityId(
                          opt.dataset.id ? Number(opt.dataset.id) : null
                        );
                        setValue('address_state', '');
                      }}
                      disabled={isCitiesLoading || !canEdit}
                      className="w-full rounded-lg border border-gray-300 p-2"
                    >
                      <option value="">
                        {isCitiesLoading ? t('form_loading_cities') : t('form_select_city')}
                      </option>
                      {filteredCities.map((city: any) => {
                        const label = getName(city.name);
                        return (
                          <option
                            key={city.id}
                            value={label}
                            data-id={city.id}
                          >
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  )}
                />
                {errors.address_city && (
                  <p className="text-sm text-red-500">
                    {errors.address_city.message}
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm text-gray-700">{t('form_state')}</label>
                <Controller
                  name="address_state"
                  control={control}
                  render={({ field: { value, onChange } }) => (
                    <select
                      {...inputProps}
                      value={value || ''}
                      onChange={(e) => onChange(e.target.value)}
                      disabled={isStatesLoading || !canEdit}
                      className="w-full rounded-lg border border-gray-300 p-2"
                    >
                      <option value="">
                        {isStatesLoading
                          ? t('form_loading_states')
                          : selectedCityId
                            ? t('form_select_state')
                            : t('form_select_city_first')}
                      </option>
                      {filteredStates.map((state: any) => {
                        const label = getName(state.name);
                        return (
                          <option key={state.id} value={label}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  )}
                />
                {errors.address_state && (
                  <p className="text-sm text-red-500">
                    {errors.address_state.message}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <Input
                  {...inputProps}
                  label={t('form_address_link')}
                  type="url"
                  placeholder="https://maps.google.com/?q=24.7136,46.6753"
                  {...register('address_link')}
                  error={errors.address_link?.message}
                />
              </div>
            </ModalFormTabPanelCard>
          </div>
        </ModalFormTabPanel>

        {/* ── Billing ── */}
        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title={t('form_pricing_title')}
              description={t('form_pricing_description')}
            >
              <Input
                {...inputProps}
                label={t('form_sessions_count')}
                type="tel"
                {...register('sessions_count')}
                error={errors.sessions_count?.message}
              />
              <Input
                {...inputProps}
                label={t('form_session_price')}
                type="tel"
                {...register('session_price')}
                error={errors.session_price?.message}
              />
              <Input
                {...inputProps}
                label={t('form_sub_total')}
                type="tel"
                {...register('sub_total')}
                error={errors.sub_total?.message}
              />
              <div>
                <label className="text-sm text-gray-700">{t('form_fees_type')}</label>
                <select
                  {...inputProps}
                  {...register('fees_type')}
                  className="w-full rounded-lg border border-gray-300 p-2"
                  disabled={!canEdit}
                >
                  {feesTypeOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Input
                  {...inputProps}
                  label={t('form_total_amount')}
                  type="tel"
                  {...register('total_amount')}
                  error={errors.total_amount?.message}
                />
                <p className="mt-1 text-xs text-gray-500">
                  {Number(watchFees) > 0
                    ? t('form_total_with_vat')
                    : t('form_total_without_vat')}
                </p>
              </div>
              <Input
                {...inputProps}
                label={t('form_remaining_payment')}
                type="tel"
                {...register('remaining_payment')}
                error={errors.remaining_payment?.message}
              />
            </ModalFormTabPanelCard>

            <ModalFormTabPanelCard
              title={t('form_payment_title')}
              description={t('form_payment_description')}
            >
              <div>
                <label className="text-sm text-gray-700">
                  {t('form_transaction_reference')}
                </label>
                <select
                  {...register('transaction_reference')}
                  disabled={!canEdit || isLockedSource}
                  className="w-full rounded-lg border border-gray-300 p-2 disabled:cursor-not-allowed disabled:bg-gray-100"
                >
                  <option value="">{t('form_select_transaction')}</option>
                  <option value="تحويل بنكي">تحويل بنكي</option>
                  <option value="تيلر">تيلر</option>
                  <option value="كاش">كاش</option>
                </select>
                {errors.transaction_reference && (
                  <p className="text-sm text-red-500">
                    {errors.transaction_reference.message}
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm text-gray-700">{t('form_customer_tier')}</label>
                <select
                  {...inputProps}
                  value={
                    (watchCustomerTier as any) ??
                    (initValues?.customer_tier || 'عادي')
                  }
                  onChange={(e) =>
                    setValue('customer_tier' as any, e.target.value, {
                      shouldValidate: false,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 p-2"
                >
                  {customerTierOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.value === 'عادي'
                        ? t('form_tier_normal')
                        : option.value === 'فضي'
                          ? t('form_tier_silver')
                          : option.value === 'ذهبي'
                            ? t('form_tier_gold')
                            : option.label}
                    </option>
                  ))}
                </select>
                <div className="mt-2">
                  <CustomerTierBadge
                    value={
                      (watchCustomerTier as any) ??
                      (initValues?.customer_tier || 'عادي')
                    }
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t('form_cc')}
                </label>
                <select
                  {...inputProps}
                  {...register('cc')}
                  className="w-full rounded-lg border border-gray-300 p-2"
                >
                  <option value="">{t('form_select_cc')}</option>
                  {CC_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.cc && (
                  <p className="mt-1 text-sm text-red-500">{errors.cc.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t('form_source_campaign')} <span className="text-red-500">*</span>
                </label>
                <select
                  {...inputProps}
                  {...register('source_campaign')}
                  className="w-full rounded-lg border border-gray-300 p-2"
                >
                  <option value="">{t('form_select_source')}</option>
                  {watchSourceCampaign &&
                  !SOURCE_CAMPAIGN_OPTIONS.some(
                    (option) => option.value === watchSourceCampaign
                  ) ? (
                    <option value={watchSourceCampaign}>
                      {watchSourceCampaign}
                    </option>
                  ) : null}
                  {SOURCE_CAMPAIGN_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.source_campaign && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.source_campaign.message}
                  </p>
                )}
              </div>
              {watchSourceCampaign === 'center' && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    {t('form_center')} <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...inputProps}
                    {...register('center_id')}
                    className="w-full rounded-lg border border-gray-300 p-2"
                    disabled={isCentersLoading || !canEdit}
                  >
                    <option value="">
                      {isCentersLoading
                        ? t('form_loading_centers')
                        : t('form_select_center')}
                    </option>
                    {centers?.data?.map((center: any) => (
                      <option key={center.id} value={String(center.id)}>
                        {center.name?.en ||
                          center.name?.ar ||
                          `Center #${center.id}`}
                      </option>
                    ))}
                  </select>
                  {errors.center_id && (
                    <p className="mt-1 text-sm text-red-500">
                      {errors.center_id.message}
                    </p>
                  )}
                </div>
              )}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t('form_paid_status')}
                </label>
                <Controller
                  name="paid"
                  control={control}
                  render={({ field: { value, onChange } }) => {
                    const paidValue =
                      value !== undefined && value !== null ? Number(value) : 0;
                    return (
                      <select
                        value={paidValue}
                        onChange={(e) => {
                          onChange(Number(e.target.value));
                        }}
                        className="w-full rounded-lg border border-gray-300 p-2 outline-none transition-all focus:border-[#143087] focus:ring-2 focus:ring-[#143087]/20"
                      >
                        <option value={0}>{t('form_unpaid')}</option>
                        <option value={1}>{t('form_paid')}</option>
                      </select>
                    );
                  }}
                />
              </div>
            </ModalFormTabPanelCard>
          </div>
        </ModalFormTabPanel>

        {/* ── Details ── */}
        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title={t('form_status_title')}
              description={t('form_status_description')}
            >
              <div>
                <label className="text-sm text-gray-700">{t('form_status')}</label>
                <select
                  {...inputProps}
                  {...register('status')}
                  className="w-full rounded-lg border border-gray-300 p-2"
                  onChange={(e) => {
                    const next = e.target.value;
                    setValue('status', next as any, { shouldValidate: true });
                    if (Number(next) !== 4 && Number(next) !== 6) {
                      setValue('status_reason', '', { shouldValidate: false });
                    } else if (
                      initValues?.status_reason === 'session_expired' &&
                      next === initValues?.status?.toString()
                    ) {
                      // Not selectable by hand, so restore it when staff switch back.
                      setValue('status_reason', 'session_expired', {
                        shouldValidate: false,
                      });
                    }
                  }}
                >
                  <option value="">{t('form_select_status')}</option>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option[optionLang]}
                    </option>
                  ))}
                </select>
                {errors.status && (
                  <p className="text-sm text-red-500">{errors.status.message}</p>
                )}
              </div>
              <Input
                {...inputProps}
                label={t('form_pain_location')}
                placeholder="e.g., ألم في الرقبة"
                {...register('pain_location')}
                error={errors.pain_location?.message}
              />
              {isCancelOrFail && (
                <>
                  <div>
                    <label className="text-sm text-gray-700">
                      {t('form_status_reason')} <span className="text-red-500">*</span>
                    </label>
                    <select
                      {...inputProps}
                      {...register('status_reason')}
                      className="w-full rounded-lg border border-gray-300 p-2"
                    >
                      <option value="">{t('form_select_reason')}</option>
                      {RESERVATION_STATUS_REASONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                      {(watchStatusReason === 'payment_timeout' ||
                        watchStatusReason === 'session_expired') && (
                        <option value={watchStatusReason} disabled>
                          {formatStatusReasonLabel(watchStatusReason)}
                        </option>
                      )}
                    </select>
                    {errors.status_reason && (
                      <p className="mt-1 text-sm text-red-500">
                        {errors.status_reason.message}
                      </p>
                    )}
                  </div>
                  {watchStatusReason === 'other' && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-gray-600">
                        {t('form_notes_required_other')}
                      </p>
                    </div>
                  )}
                </>
              )}
              <div className="sm:col-span-2">
                <Input
                  {...inputProps}
                  label={t('form_notes')}
                  placeholder="e.g., حجز ضيف جديد"
                  {...register('notes')}
                  error={errors.notes?.message}
                />
              </div>
              <div className="sm:col-span-2">
                <Textarea
                  {...inputProps}
                  label={t('form_operation_notes')}
                  placeholder="e.g., ملاحظات العملية"
                  rows={4}
                  {...register('operation_notes')}
                  error={errors.operation_notes?.message}
                />
              </div>
              <Input
                {...inputProps}
                label={t('form_rework')}
                type="number"
                min={0}
                {...register('rework', { valueAsNumber: true })}
                error={errors.rework?.message}
              />
            </ModalFormTabPanelCard>
          </div>
        </ModalFormTabPanel>

        {/* ── Sessions ── */}
        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title={t('form_dates_title')}
              description={t('form_dates_description')}
              contentClassName="sm:grid-cols-1"
            >
              {watchDates?.map((_, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-lg border border-gray-200 bg-white p-4"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {t('form_session_n', { n: index + 1 })}
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      {...inputProps}
                      label={t('form_date')}
                      type="date"
                      {...register(`dates.${index}.date` as const)}
                      error={errors.dates?.[index]?.date?.message}
                    />
                    <Input
                      {...inputProps}
                      label={t('form_time')}
                      type="time"
                      {...register(`dates.${index}.time` as const)}
                      error={errors.dates?.[index]?.time?.message}
                    />
                    <div>
                      <label className="text-sm text-gray-700">{t('form_time_period')}</label>
                      <select
                        {...inputProps}
                        {...register(`dates.${index}.time_period` as const)}
                        className="w-full rounded-lg border border-gray-300 p-2"
                      >
                        {timePeriodOptions(
                          watchDates?.[index]?.time_period
                        ).map((period) => (
                          <option key={period.id} value={period.id}>
                            {period.id === 'morning' ||
                            period.id === 'afternoon' ||
                            period.id === 'evening'
                              ? t(`form_period_${period.id}`)
                              : period.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-gray-700">{t('form_doctor')}</label>
                      <select
                        {...inputProps}
                        {...register(`dates.${index}.doctor_id` as const)}
                        className="w-full rounded-lg border border-gray-300 p-2"
                        disabled={isDoctorsLoading}
                      >
                        <option value="">
                          {isDoctorsLoading ? t('form_loading') : t('form_select_doctor')}
                        </option>
                        {doctors?.data?.map((doctor: any) => (
                          <option key={doctor.id} value={doctor.id}>
                            {doctor.name?.en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-sm text-gray-700">{t('form_status')}</label>
                      <select
                        {...inputProps}
                        {...register(`dates.${index}.status` as const)}
                        className="w-full rounded-lg border border-gray-300 p-2"
                      >
                        {dateStatusOptions.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s[optionLang]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              {watchDates && watchDates.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    {...inputProps}
                    size="sm"
                    onClick={() => {
                      const currentStatus = watch(`dates.0.status`);
                      if (currentStatus) {
                        applyStatusToAllDates(currentStatus);
                      }
                    }}
                  >
                    {t('form_apply_status_all')}
                  </Button>
                  <Button
                    type="button"
                    {...inputProps}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const currentDoctor = watch(`dates.0.doctor_id`);
                      if (currentDoctor) {
                        applyDoctorToAllDates(currentDoctor);
                      }
                    }}
                  >
                    {t('form_apply_doctor_all')}
                  </Button>
                </div>
              )}

              {errors.dates && typeof errors.dates?.message === 'string' && (
                <p className="text-sm text-red-500">{errors.dates.message}</p>
              )}
            </ModalFormTabPanelCard>
          </div>
        </ModalFormTabPanel>
      </ModalFormTabs>

      <ModalFormTabsFooter
        activeTab={activeTab}
        tabCount={RESERVATION_TABS.length}
        onPrev={() => goToTab(activeTab - 1)}
        onNext={() => goToTab(activeTab + 1)}
 gate={stepGate}
        onCancel={closeModal}
        isLoading={isCreating || isUpdating}
        disabled={isCreating || isUpdating || !canEdit}
        submitLabel={
          initValues ? t('form_update_title') : t('form_create_title')
        }
      />
    </form>
    </FormProvider>
  );
}
