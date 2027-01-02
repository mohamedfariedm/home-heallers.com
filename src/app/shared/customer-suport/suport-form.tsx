import ExistingPhoneAlert from '@/app/shared/customer-lookup/existing-phone-alert';
import AlternativePhonesField from '@/app/shared/customer-lookup/alternative-phones-field';
import {
  alternativePhonesPayload,
  initialAlternativePhones,
} from '@/utils/validators/alternative-phones.schema';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PiXBold,
  PiUser,
  PiBriefcase,
  PiPhone,
  PiCalendarBlank,
} from 'react-icons/pi';
import {
  Controller,
  SubmitHandler,
  useWatch,
  type Control,
  type FieldErrors,
} from 'react-hook-form';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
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
import { useModal } from '@/app/shared/modal-views/use-modal';
import {
  LeadFormInput,
  draftLeadFormSchema,
  leadFormSchema,
} from '@/utils/validators/suport-form.schema';
import { isDraftStatus } from '@/app/shared/customer-suport/kanban-status-columns';
import { CC_OPTIONS } from '@/app/shared/cc-options';
import { SOURCE_CAMPAIGN_OPTIONS } from '@/app/shared/source-campaign-options';
import {
  LEAD_REASON_CALL_OPTIONS,
  LEAD_STATUS_REASONS,
} from '@/config/dashboard-enums';
import {
  formatCommunicationChannelLabel,
  isMarketingSystemCommunicationChannel,
  kanbanOutboundCommunicationChannelOptions,
  kanbanOperationCommunicationChannelOptions,
  kanbanSeoCommunicationChannelOptions,
} from '@/app/shared/customer-suport/kanban-column-select-options';
import { Textarea } from '@/components/ui/textarea';
import { useCreateCustomerSupport, useUpdateCustomerSupport } from '@/framework/customer-suport';
import { useCities } from '@/framework/cities';
import { useStates } from '@/framework/states';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import axios from 'axios';
import Cookies from 'js-cookie';
import { UiString } from '@/components/ui/ui-string';

function getLocationLabel(nameField: unknown): string {
  return resolveLocalizedName(nameField);
}

function matchesStoredLocationName(nameField: unknown, stored: string): boolean {
  if (!stored?.trim()) return false;
  const trimmed = stored.trim();
  return (
    resolveLocalizedName(nameField, 'en') === trimmed ||
    resolveLocalizedName(nameField, 'ar') === trimmed
  );
}

function LeadCityStateFields({
  control,
  setValue,
  errors,
  initCity,
  initState,
  activeCities,
  activeStates,
  isCitiesLoading,
  isStatesLoading,
  selectedCityId,
  setSelectedCityId,
  filteredStates,
}: {
  control: any;
  setValue: (name: 'city' | 'state', value: string) => void;
  errors: any;
  initCity?: string;
  initState?: string;
  activeCities: any[];
  activeStates: any[];
  isCitiesLoading: boolean;
  isStatesLoading: boolean;
  selectedCityId: number | null;
  setSelectedCityId: (id: number | null) => void;
  filteredStates: any[];
}) {
  const syncedLeadKey = useRef<string | null>(null);

  useEffect(() => {
    if (!activeCities.length) return;

    const leadKey = `${initCity ?? ''}|${initState ?? ''}`;
    if (syncedLeadKey.current === leadKey) return;

    if (!(initCity || '').trim()) {
      syncedLeadKey.current = leadKey;
      setSelectedCityId(null);
      return;
    }

    const cityMatch = activeCities.find((city: any) =>
      matchesStoredLocationName(city.name, initCity!)
    );
    if (!cityMatch) {
      syncedLeadKey.current = leadKey;
      return;
    }

    const cityLabel = getLocationLabel(cityMatch.name);
    setSelectedCityId(cityMatch.id);
    setValue('city', cityLabel);

    const stateName = (initState || '').trim();
    if (stateName) {
      const stateMatch = activeStates
        .filter((state: any) => state.city?.id === cityMatch.id)
        .find((state: any) => matchesStoredLocationName(state.name, stateName));

      if (stateMatch) {
        setValue('state', getLocationLabel(stateMatch.name));
      }
    }

    syncedLeadKey.current = leadKey;
  }, [activeCities, activeStates, initCity, initState, setValue, setSelectedCityId]);

  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-900"><UiString value="City" /></label>
        <Controller
          name="city"
          control={control}
          render={({ field: { value, onChange } }) => (
            <select
              value={value || ''}
              onChange={(e) => {
                const option = e.target.options[e.target.selectedIndex];
                onChange(e.target.value);
                setSelectedCityId(option.dataset.id ? Number(option.dataset.id) : null);
                setValue('state', '');
              }}
              disabled={isCitiesLoading}
              className="h-10 w-full rounded-md border border-gray-300 bg-white p-2 outline-none transition-all focus:border-[#143087] focus:ring-2 focus:ring-[#143087]/20"
            >
              <option value="">
                {isCitiesLoading ? 'Loading cities...' : 'Select City'}
              </option>
              {activeCities.map((city: any) => {
                const label = getLocationLabel(city.name);
                return (
                  <option key={city.id} value={label} data-id={city.id}>
                    {label}
                  </option>
                );
              })}
            </select>
          )}
        />
        {errors.city && (
          <p className="mt-1 text-sm text-red-500">{errors.city.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-900"><UiString value="State / Region" /></label>
        <Controller
          name="state"
          control={control}
          render={({ field: { value, onChange } }) => (
            <select
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              disabled={isStatesLoading || !selectedCityId}
              className="h-10 w-full rounded-md border border-gray-300 bg-white p-2 outline-none transition-all focus:border-[#143087] focus:ring-2 focus:ring-[#143087]/20"
            >
              <option value="">
                {isStatesLoading
                  ? 'Loading states...'
                  : selectedCityId
                    ? 'Select State / Region'
                    : 'Select a city first'}
              </option>
              {filteredStates.map((state: any) => {
                const label = getLocationLabel(state.name);
                return (
                  <option key={state.id} value={label}>
                    {label}
                  </option>
                );
              })}
            </select>
          )}
        />
        {errors.state && (
          <p className="mt-1 text-sm text-red-500">{errors.state.message}</p>
        )}
      </div>
    </div>
  );
}

/** Checks every phone of the new ticket while it is typed. */
function NewLeadPhoneAlert({ control }: { control: Control<LeadFormInput> }) {
  const [mobile, home, booking, alternatives] = useWatch({
    control,
    name: [
      'mobile_phone',
      'home_phone',
      'booking_phone_number',
      'alternative_phones',
    ],
  });

  return (
    <ExistingPhoneAlert
      mobile={mobile || ''}
      alternativePhones={[home || '', booking || '', ...(alternatives ?? [])]}
    />
  );
}

type LeadTabId = 'contact' | 'lead' | 'call' | 'booking';

const LEAD_TABS: {
  id: LeadTabId;
  label: string;
  icon: typeof PiUser;
}[] = [
  { id: 'contact', label: 'Contact', icon: PiUser },
  { id: 'lead', label: 'Lead', icon: PiBriefcase },
  { id: 'call', label: 'Call details', icon: PiPhone },
  { id: 'booking', label: 'Booking & ads', icon: PiCalendarBlank },
];

const CONTACT_ERROR_KEYS = [
  'first_name',
  'middle_name',
  'last_name',
  'name',
  'age',
  'gender',
  'mobile_phone',
  'home_phone',
  'booking_phone_number',
  'alternative_phones',
  'address_1',
  'city',
  'state',
];

const LEAD_ERROR_KEYS = [
  'offer',
  'agent_name',
  'status',
  'reason',
  'status_reason',
  'source_campaign',
  'communication_channel',
  'reason_call',
  'cc',
  'rework',
  'communication_times',
];

const CALL_ERROR_KEYS = [
  'activity_code',
  'call_sub_result',
  'will_call_us_again_reason',
  'not_interested_reason',
  'inquiry_only_reason',
  'injection_date',
  'duplicate_lead',
  'call_count',
  'modified_by',
  'patient_id',
  'phonecall_patient_id',
  'description',
  'first_call_time',
  'last_call_result',
  'last_call_total_duration',
  'last_phone',
  'last_call_created_by',
  'booking_count',
];

const BOOKING_ERROR_KEYS = [
  'reservation_date_1',
  'doctor1',
  'notes',
  'ads',
  'ad_set',
  'no_show_lost_reason',
  'specialtie_1',
  'specialtie_2',
  'specialtie_3',
  'ads_name',
  'created_by',
  'event_agent_name',
];

function leadTabHasErrors(
  tabId: LeadTabId,
  errors: FieldErrors<LeadFormInput> | Record<string, unknown>
): boolean {
  const has = (keys: string[]) =>
    keys.some((key) => Boolean((errors as Record<string, unknown>)?.[key]));

  switch (tabId) {
    case 'contact':
      return has(CONTACT_ERROR_KEYS);
    case 'lead':
      return has(LEAD_ERROR_KEYS);
    case 'call':
      return has(CALL_ERROR_KEYS);
    case 'booking':
      return has(BOOKING_ERROR_KEYS);
    default:
      return false;
  }
}

export default function CreateOrUpdateLead({
  initValues,
  type,
  showSystemChannels = false,
}: {
  initValues?: any;
  type: string;
  /** Marketing kanban edit shows Blog Lead Form and Offer Popup as text only. */
  showSystemChannels?: boolean;
}) {
  const { closeModal } = useModal();
  const isInbound = type === 'operation';
  const isSeo = type === 'seo';
  const isMarketingEdit = !isSeo && !isInbound && Boolean(initValues);
  const sourceCampaignOptions = SOURCE_CAMPAIGN_OPTIONS;
  const currentChannel = String(initValues?.communication_channel || '');
  const viewOnlySystemChannel =
    showSystemChannels &&
    isMarketingEdit &&
    isMarketingSystemCommunicationChannel(currentChannel);
  const communicationChannelOptions = isSeo
    ? kanbanSeoCommunicationChannelOptions
    : isInbound
      ? kanbanOperationCommunicationChannelOptions
      : kanbanOutboundCommunicationChannelOptions;
  const [lang, setLang] = useState<'en' | 'ar'>('en');
    const { mutate: createSupport, isPending: isCreating } = useCreateCustomerSupport();
    const { mutate: updateSupport, isPending: isUpdating } = useUpdateCustomerSupport();
  const [loading, setLoading] = useState(false);
  const [packages, setPackages] = useState<any[]>([]);
  const [packagesLoading, setPackagesLoading] = useState<boolean>(false);
  const [selectedOffer, setSelectedOffer] = useState<string>('');
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const stepGate = useTabStepGate({ enabled: !initValues, tabs: LEAD_TABS, tabHasErrors: leadTabHasErrors, activeTab, setActiveTab });

  const { data: citiesData, isLoading: isCitiesLoading } = useCities('limit=1000');
  const { data: statesData, isLoading: isStatesLoading } = useStates('limit=1000');

  const activeCities = useMemo(
    () =>
      (citiesData?.data ?? []).filter(
        (city: any) => city.status === '1' || city.status === 'Published'
      ),
    [citiesData]
  );

  const activeStates = useMemo(
    () =>
      (statesData?.data ?? []).filter(
        (state: any) => state.status === '1' || state.status === 'Published'
      ),
    [statesData]
  );

  const filteredStates = useMemo(
    () =>
      selectedCityId
        ? activeStates.filter((state: any) => state.city?.id === selectedCityId)
        : [],
    [activeStates, selectedCityId]
  );

  useEffect(() => {
    if (initValues) {
      setLang(initValues?.lang || 'en');
      setSelectedOffer((initValues?.offer || '').toString().trim());
    }
  }, [initValues]);

  // Fetch packages for Offer select
  useEffect(() => {
    const fetchPackages = async () => {
      try {
        setPackagesLoading(true);
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_API_ENDPOINT}/packages`,
          {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${Cookies.get('auth_token')}`,
          },
        });
        setPackages(res?.data?.data || []);
      } catch (e) {
        setPackages([]);
      } finally {
        setPackagesLoading(false);
      }
    };
    fetchPackages();
  }, []);

  // Normalize default selected offer once packages arrive
  useEffect(() => {
    if (!initValues) return;
    const raw = (initValues.offer ?? '').toString().trim();
    if (!raw || packages.length === 0) return;

    // If current selected already matches one of option values (AR name), keep it
    const existsByAr = packages.some((p: any) => (p?.name?.ar || '').trim() === selectedOffer);
    if (selectedOffer && existsByAr) return;

    // Try match by AR
    let match = packages.find((p: any) => (p?.name?.ar || '').trim() === raw);
    // Try match by EN
    if (!match) match = packages.find((p: any) => (p?.name?.en || '').trim() === raw);
    // Try match by id if numeric
    if (!match && !isNaN(Number(raw))) match = packages.find((p: any) => Number(p?.id) === Number(raw));

    if (match) {
      const arValue = (match?.name?.ar || '').trim();
      setSelectedOffer(arValue);
    }
  }, [packages, initValues, selectedOffer]);

  const onSubmit: SubmitHandler<LeadFormInput> = (data) => {
    try {
      const requestBody = {
        type,
        name: data.name || '',
        first_name: data.first_name || '',
        middle_name: data.middle_name || '',
        last_name: data.last_name || '',
        offer: data.offer || '',
        agent_name: data.agent_name || '',
        status: initValues?.id ? (initValues?.status || data.status) : 'new',
        reason: data.reason || '',
        status_reason: data.status_reason || '',
        age: data.age || '',
        gender: data.gender || '',
        lead_source: data.lead_source || '',
        mobile_phone: data.mobile_phone || '',
        booking_phone_number: data.booking_phone_number || '',
        home_phone: data.home_phone || '',
        ...alternativePhonesPayload(data.alternative_phones),
        address_1: data.address_1 || '',
        city: data.city || '',
        state: data.state || '',
        source_campaign: data.source_campaign || '',
        activity_code: data.activity_code || '',
        call_sub_result: data.call_sub_result || '',
        will_call_us_again_reason: data.will_call_us_again_reason || '',
        not_interested_reason: data.not_interested_reason || '',
        inquiry_only_reason: data.inquiry_only_reason || '',
        injection_date: data.injection_date || null,
        duplicate_lead: data.duplicate_lead || null,
        call_count: data.call_count || 0,
        modified_by: data.modified_by || '',
        patient_id: data.patient_id || '',
        phonecall_patient_id: data.phonecall_patient_id || '',
        description: data.description || '',
        first_call_time: data.first_call_time || null,
        last_call_result: data.last_call_result || '',
        last_call_total_duration: data.last_call_total_duration || 0,
        last_phone: data.last_phone || '',
        last_call_created_by: data.last_call_created_by || '',
        booking_count: data.booking_count || 0,
        reservation_date_1: data.reservation_date_1 || null,
        doctor1: data.doctor1 || '',
        notes: data.notes || '',
        ads: data.ads || '',
        ad_set: data.ad_set || '',
        no_show_lost_reason: data.no_show_lost_reason || '',
        specialtie_1: data.specialtie_1 || '',
        specialtie_2: data.specialtie_2 || '',
        specialtie_3: data.specialtie_3 || '',
        ads_name: data.ads_name || '',
        created_by: data.created_by || '',
        event_agent_name: data.event_agent_name || '',
        communication_channel: isSeo ? 'Lead Form' : data.communication_channel || '',
        rework: Number(data.rework ?? 0),
        communication_times: Number(data.communication_times ?? 0),
        ...(isInbound ? { reason_call: data.reason_call || null } : {}),
        ...(data.cc ? { cc: data.cc } : {}),
      };

      if (initValues?.id) {
        updateSupport({ lead_id: initValues.id, ...requestBody });
      } else {
        createSupport(requestBody);
      }

      setLoading(true);
    } catch (error) {
      console.error('Error submitting lead form:', error);
      setLoading(false);
    }
  };

  const onInvalid = (formErrors: FieldErrors<LeadFormInput>) => {
    const tabIndex = LEAD_TABS.findIndex((tab) =>
      leadTabHasErrors(tab.id, formErrors)
    );
    if (tabIndex >= 0) setActiveTab(tabIndex);
  };

  const goToTab = (index: number) => {
    setActiveTab(Math.max(0, Math.min(LEAD_TABS.length - 1, index)));
  };

  // Extract Created By and Modified By from activity logs
  const activityLogs = initValues?.activity_logs || [];
  // Find creation log (often the last one if sorted by date desc)
  const creationLog = [...activityLogs].reverse().find((log: any) => 
    log.description?.toLowerCase().includes('created')
  );
  // Find latest update log (first one if sorted by date desc)
  const latestUpdateLog = activityLogs.find((log: any) => 
    log.description?.toLowerCase().includes('updated')
  );

  const createdByName = creationLog?.causer_name || initValues?.created_by || '';
  const modifiedByName = latestUpdateLog?.causer_name || initValues?.modified_by || '';

  return (
    <Form<LeadFormInput>
      onSubmit={onSubmit}
      onInvalid={onInvalid}
      validationSchema={
        isDraftStatus(initValues?.status) ? draftLeadFormSchema : leadFormSchema
      }
      useFormProps={{
        defaultValues: {
          name: initValues?.name || '',
          first_name: initValues?.first_name || '',
          middle_name: initValues?.middle_name || '',
          last_name: initValues?.last_name || '',
          offer: initValues?.offer || '',
          agent_name: initValues?.agent_name || '',
          status: initValues?.status || 'new', // Default to 'new' when creating
          reason: initValues?.reason || '',
          status_reason: initValues?.status_reason || '',
          age: initValues?.age || '',
          gender: initValues?.gender || '',
          lead_source: initValues?.lead_source || '',
          mobile_phone: initValues?.mobile_phone || '',
          booking_phone_number: initValues?.booking_phone_number || '',
          home_phone: initValues?.home_phone || '',
          alternative_phones: initialAlternativePhones(initValues),
          address_1: initValues?.address_1 || '',
          city: initValues?.city || '',
          state: initValues?.state || '',
          source_campaign: initValues?.source_campaign || '',
          activity_code: initValues?.activity_code || '',
          call_sub_result: initValues?.call_sub_result || '',
          will_call_us_again_reason: initValues?.will_call_us_again_reason || '',
          not_interested_reason: initValues?.not_interested_reason || '',
          inquiry_only_reason: initValues?.inquiry_only_reason || '',
          injection_date: initValues?.injection_date || '',
          duplicate_lead: initValues?.duplicate_lead || '',
          call_count: initValues?.call_count || 0,
          modified_by: modifiedByName,
          patient_id: initValues?.patient_id || '',
          phonecall_patient_id: initValues?.phonecall_patient_id || '',
          description: initValues?.description || '',
          first_call_time: initValues?.first_call_time || '',
          last_call_result: initValues?.last_call_result || '',
          last_call_total_duration: initValues?.last_call_total_duration || 0,
          last_phone: initValues?.last_phone || '',
          last_call_created_by: initValues?.last_call_created_by || '',
          booking_count: initValues?.booking_count || 0,
          reservation_date_1: initValues?.reservation_date_1 || '',
          doctor1: initValues?.doctor1 || '',
          notes: initValues?.notes || '',
          ads: initValues?.ads || '',
          ad_set: initValues?.ad_set || '',
          no_show_lost_reason: initValues?.no_show_lost_reason || '',
          specialtie_1: initValues?.specialtie_1 || '',
          specialtie_2: initValues?.specialtie_2 || '',
          specialtie_3: initValues?.specialtie_3 || '',
          ads_name: initValues?.ads_name || '',
          created_by: createdByName,
          event_agent_name: initValues?.event_agent_name || '',
          communication_channel: isSeo
            ? 'Lead Form'
            : initValues?.communication_channel || (isInbound ? 'Call' : ''),
          reason_call: initValues?.reason_call || '',
          cc: initValues?.cc || '',
          rework: initValues?.rework ?? 0,
          communication_times: initValues?.communication_times ?? 0,
        },
      }}
      className={modalFormTabsClassName}
    >
      {({ register, control, setValue, formState: { errors } }) => {
        const tabsWithErrors: ModalFormTabItem[] = LEAD_TABS.map((tab) => ({
          ...tab,
          hasError: leadTabHasErrors(tab.id, errors),
        }));

        return (
          <>
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] shadow">
                  <PiUser className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">
                    <UiString value={initValues ? 'Update Lead' : 'Create Lead'} />
                  </h4>
                  <p className="mt-0.5 text-xs text-gray-400">
                    <UiString value="Fill each tab — save stays available on every step" />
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
              {/* ── Contact ── */}
              <ModalFormTabPanel>
                <div className="space-y-5">
                  <ModalFormTabPanelCard
                    title="Contact information"
                    description="Name, demographics, phones, and address"
                    contentClassName="sm:grid-cols-1"
                  >
                    <div className="grid grid-cols-3 gap-4">
                      <Input label="First Name" {...register('first_name')} error={errors.first_name?.message} />
                      <Input label="Middle Name" {...register('middle_name')} error={errors.middle_name?.message} />
                      <Input label="Last Name" {...register('last_name')} error={errors.last_name?.message} />
                    </div>

                    <Input label="Full Name" {...register('name')} error={errors.name?.message} />

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Age" type="number" {...register('age')} error={errors.age?.message} />
                      <div>
                        <label><UiString value="Gender" /></label>
                        <select {...register('gender')} className="w-full border border-gray-300 rounded-lg p-2">
                          <option value=""><UiString value="Select Gender" /></option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                        </select>
                        {errors.gender && <p className="text-sm text-red-500">{errors.gender.message}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <Input label="Primary mobile" {...register('mobile_phone')} error={errors.mobile_phone?.message} />
                      <Input label="Home Phone" {...register('home_phone')} error={errors.home_phone?.message} />
                      <Input label="Booking Phone" {...register('booking_phone_number')} error={errors.booking_phone_number?.message} />
                    </div>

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

                    {!initValues ? <NewLeadPhoneAlert control={control} /> : null}

                    <Input label="Address" {...register('address_1')} error={errors.address_1?.message} />

                    <LeadCityStateFields
                      control={control}
                      setValue={setValue}
                      errors={errors}
                      initCity={initValues?.city}
                      initState={initValues?.state}
                      activeCities={activeCities}
                      activeStates={activeStates}
                      isCitiesLoading={isCitiesLoading}
                      isStatesLoading={isStatesLoading}
                      selectedCityId={selectedCityId}
                      setSelectedCityId={setSelectedCityId}
                      filteredStates={filteredStates}
                    />
                  </ModalFormTabPanelCard>
                </div>
              </ModalFormTabPanel>

              {/* ── Lead ── */}
              <ModalFormTabPanel>
                <div className="space-y-5">
                  <ModalFormTabPanelCard
                    title="Lead details"
                    description="Offer, agent, status, source, and communication"
                    contentClassName="sm:grid-cols-1"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm text-gray-700"><UiString value="Offer" /></label>
                        <select
                          {...register('offer')}
                          className="w-full border border-gray-300 rounded-lg p-2"
                          disabled={packagesLoading}
                          value={selectedOffer}
                          onChange={(e) => {
                            const v = e.target.value;
                            setSelectedOffer(v);
                          }}
                        >
                          <option value="">{packagesLoading ? 'Loading...' : 'Select Offer (Package)'}</option>
                          {packages.map((pkg: any) => (
                            <option key={pkg?.name?.ar} value={String(pkg?.name?.ar)}>
                              {pkg?.name?.ar ||pkg?.name?.en ||  `Package #${pkg.id}`}
                            </option>
                          ))}
                        </select>
                        {errors.offer && <p className="text-sm text-red-500">{errors.offer.message}</p>}
                      </div>
                      <Input label="Agent Name" {...register('agent_name')} error={errors.agent_name?.message} />
                    </div>

                    <input type="hidden" {...register('status')} />
                    <Input label="Chief Comment" {...register('reason')} error={errors.reason?.message} />

                    {(String(initValues?.status || '').toLowerCase() === 'failed' ||
                      String(initValues?.status || '').toLowerCase() === 'closed') && (
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-900">
                          Status Reason <span className="text-red-500">*</span>
                        </label>
                        <select
                          {...register('status_reason')}
                          className="h-10 w-full rounded-md border border-gray-300 bg-white p-2 outline-none transition-all focus:border-[#143087] focus:ring-2 focus:ring-[#143087]/20"
                        >
                          <option value=""><UiString value="Select reason" /></option>
                          {LEAD_STATUS_REASONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {errors.status_reason && (
                          <p className="mt-1 text-sm text-red-500">{errors.status_reason.message}</p>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1">Source <span className="text-red-500">*</span></label>
                        <select 
                          {...register('source_campaign')} 
                          className="w-full border border-gray-300 rounded-md p-2 h-10 bg-white focus:ring-2 focus:ring-[#143087]/20 focus:border-[#143087] outline-none transition-all"
                        >
                          <option value=""><UiString value="Select Source" /></option>
                          {sourceCampaignOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {errors.source_campaign && <p className="text-sm text-red-500 mt-1">{errors.source_campaign.message}</p>}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1"><UiString value="Communication Channel" /> <span className="text-red-500">*</span></label>
                      {viewOnlySystemChannel ? (
                        <>
                          <p className="flex h-10 items-center rounded-md border border-gray-200 bg-gray-50 px-3 text-sm text-gray-900">
                            {formatCommunicationChannelLabel(currentChannel)}
                          </p>
                          <input type="hidden" {...register('communication_channel')} />
                        </>
                      ) : (
                        <select
                          {...register('communication_channel')}
                          className="w-full border border-gray-300 rounded-md p-2 h-10 bg-white focus:ring-2 focus:ring-[#143087]/20 focus:border-[#143087] outline-none transition-all"
                        >
                          {!isInbound && !isSeo && <option value=""><UiString value="Select Communication Channel" /></option>}
                          {communicationChannelOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      )}
                      {errors.communication_channel && <p className="text-sm text-red-500 mt-1">{errors.communication_channel.message}</p>}
                    </div>

                    {isInbound && (
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-900"><UiString value="Reason Call" /></label>
                        <select
                          {...register('reason_call')}
                          className="h-10 w-full rounded-md border border-gray-300 bg-white p-2 outline-none transition-all focus:border-[#143087] focus:ring-2 focus:ring-[#143087]/20"
                        >
                          <option value=""><UiString value="Select Reason Call" /></option>
                          {LEAD_REASON_CALL_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {errors.reason_call && (
                          <p className="mt-1 text-sm text-red-500">{errors.reason_call.message}</p>
                        )}
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-900"><UiString value="CC" /></label>
                      <select
                        {...register('cc')}
                        className="h-10 w-full rounded-md border border-gray-300 bg-white p-2 outline-none transition-all focus:border-[#143087] focus:ring-2 focus:ring-[#143087]/20"
                      >
                        <option value=""><UiString value="Select CC" /></option>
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

                    <div className="grid grid-cols-2 gap-4">
                      <Input
                        label="Rework"
                        type="number"
                        min={0}
                        {...register('rework', { valueAsNumber: true })}
                        error={errors.rework?.message}
                      />
                      <Input
                        label="Communication Times"
                        type="number"
                        min={0}
                        {...register('communication_times', { valueAsNumber: true })}
                        error={errors.communication_times?.message}
                      />
                    </div>
                  </ModalFormTabPanelCard>
                </div>
              </ModalFormTabPanel>

              {/* ── Call details ── */}
              <ModalFormTabPanel>
                <div className="space-y-5">
                  <ModalFormTabPanelCard
                    title="Call details"
                    description="Activity, outcomes, patient IDs, and call history"
                    contentClassName="sm:grid-cols-1"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Activity Code" {...register('activity_code')} error={errors.activity_code?.message} />
                      <Input label="Call Sub Result" {...register('call_sub_result')} error={errors.call_sub_result?.message} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Will Call Again Reason" {...register('will_call_us_again_reason')} error={errors.will_call_us_again_reason?.message} />
                      <Input label="Not Interested Reason" {...register('not_interested_reason')} error={errors.not_interested_reason?.message} />
                    </div>

                    <Input label="Inquiry Only Reason" {...register('inquiry_only_reason')} error={errors.inquiry_only_reason?.message} />

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Injection Date" type="date" {...register('injection_date')} error={errors.injection_date?.message} />
                      <Input label="Duplicate Lead" {...register('duplicate_lead')} error={errors.duplicate_lead?.message} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Call Count" type="number" {...register('call_count')} error={errors.call_count?.message} />
                      <Input label="Modified By" {...register('modified_by')} error={errors.modified_by?.message} disabled />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Patient ID" {...register('patient_id')} error={errors.patient_id?.message} />
                      <Input label="Phone Call Patient ID" {...register('phonecall_patient_id')} error={errors.phonecall_patient_id?.message} />
                    </div>

                    <Textarea label="Description" {...register('description')} error={errors.description?.message}  rows={3} />

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="First Call Time" type="datetime-local" {...register('first_call_time')} error={errors.first_call_time?.message} />
                      <Input label="Last Call Result" {...register('last_call_result')} error={errors.last_call_result?.message} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input
                        label="Last Call Duration"
                        type="number"
                        min={0}
                        {...register('last_call_total_duration', {
                          min: { value: 0, message: 'Must be greater than or equal 0' },
                          valueAsNumber: true,
                        })}
                        error={errors.last_call_total_duration?.message}
                      />
                      <Input label="Last Phone" {...register('last_phone')} error={errors.last_phone?.message} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Last Call Created By" {...register('last_call_created_by')} error={errors.last_call_created_by?.message} />
                      <Input label="Booking Count" type="number" {...register('booking_count')} error={errors.booking_count?.message} />
                    </div>
                  </ModalFormTabPanelCard>
                </div>
              </ModalFormTabPanel>

              {/* ── Booking & ads ── */}
              <ModalFormTabPanel>
                <div className="space-y-5">
                  <ModalFormTabPanelCard
                    title="Booking & ads"
                    description="Reservation, specialties, and ad attribution"
                    contentClassName="sm:grid-cols-1"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Reservation Date" type="date" {...register('reservation_date_1')} error={errors.reservation_date_1?.message} />
                      <Input label="Doctor" {...register('doctor1')} error={errors.doctor1?.message} />
                    </div>

                    <Textarea label="Notes" {...register('notes')} error={errors.notes?.message}  rows={3} />

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Ads" {...register('ads')} error={errors.ads?.message} />
                      <Input label="Ad Set" {...register('ad_set')} error={errors.ad_set?.message} />
                    </div>

                    <Input label="No Show Lost Reason" {...register('no_show_lost_reason')} error={errors.no_show_lost_reason?.message} />

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1"><UiString value="Specialty 1" /></label>
                        <select 
                          {...register('specialtie_1')} 
                          className="w-full border border-gray-300 rounded-md p-2 h-10 bg-white focus:ring-2 focus:ring-[#143087]/20 focus:border-[#143087] outline-none transition-all"
                        >
                          <option value=""><UiString value="Select Specialty" /></option>
                          <option value="Physiotherapy"><UiString value="Physiotherapy" /></option>
                          <option value="Nursing visits"><UiString value="Nursing visits" /></option>
                          <option value="Doctors visits"><UiString value="Doctors visits" /></option>
                          <option value="Caregivers"><UiString value="Caregivers" /></option>
                          <option value="Extendcare"><UiString value="Extendcare" /></option>
                        </select>
                        {errors.specialtie_1 && <p className="text-sm text-red-500 mt-1">{errors.specialtie_1.message}</p>}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1"><UiString value="Specialty 2" /></label>
                        <select 
                          {...register('specialtie_2')} 
                          className="w-full border border-gray-300 rounded-md p-2 h-10 bg-white focus:ring-2 focus:ring-[#143087]/20 focus:border-[#143087] outline-none transition-all"
                        >
                          <option value=""><UiString value="Select Specialty" /></option>
                          <option value="Physiotherapy"><UiString value="Physiotherapy" /></option>
                          <option value="Nursing visits"><UiString value="Nursing visits" /></option>
                          <option value="Doctors visits"><UiString value="Doctors visits" /></option>
                          <option value="Caregivers"><UiString value="Caregivers" /></option>
                          <option value="Extendcare"><UiString value="Extendcare" /></option>
                        </select>
                        {errors.specialtie_2 && <p className="text-sm text-red-500 mt-1">{errors.specialtie_2.message}</p>}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1"><UiString value="Specialty 3" /></label>
                        <select 
                          {...register('specialtie_3')} 
                          className="w-full border border-gray-300 rounded-md p-2 h-10 bg-white focus:ring-2 focus:ring-[#143087]/20 focus:border-[#143087] outline-none transition-all"
                        >
                          <option value=""><UiString value="Select Specialty" /></option>
                          <option value="Physiotherapy"><UiString value="Physiotherapy" /></option>
                          <option value="Nursing visits"><UiString value="Nursing visits" /></option>
                          <option value="Doctors visits"><UiString value="Doctors visits" /></option>
                          <option value="Caregivers"><UiString value="Caregivers" /></option>
                          <option value="Extendcare"><UiString value="Extendcare" /></option>
                        </select>
                        {errors.specialtie_3 && <p className="text-sm text-red-500 mt-1">{errors.specialtie_3.message}</p>}
                      </div>
                    </div>

                    <div>
                      <Input label="Ads Name" {...register('ads_name')} error={errors.ads_name?.message} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Created By" {...register('created_by')} error={errors.created_by?.message} disabled />
                      <Input label="Event Agent Name" {...register('event_agent_name')} error={errors.event_agent_name?.message} />
                    </div>
                  </ModalFormTabPanelCard>
                </div>
              </ModalFormTabPanel>
            </ModalFormTabs>

            <ModalFormTabsFooter
              activeTab={activeTab}
              tabCount={LEAD_TABS.length}
              onPrev={() => goToTab(activeTab - 1)}
              onNext={() => goToTab(activeTab + 1)}
 gate={stepGate}
              onCancel={closeModal}
              isLoading={isCreating || isUpdating}
              disabled={isCreating || isUpdating}
              submitLabel={initValues ? 'Update Lead' : 'Create Lead'}
            />
          </>
        );
      }}
    </Form>
  );
}
