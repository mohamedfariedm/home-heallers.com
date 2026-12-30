'use client';

import { useUiString } from '@/hooks/use-ui-string';
import {
  ModalFormHeader,
  ModalFormFooter,
  modalFormClassName,
} from '@/components/ui/modal-form-shell';

import { forwardRef, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ar } from 'date-fns/locale';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import {
  PiPlusBold,
  PiTrashBold,
  PiXBold,
  PiTicket,
  PiCalendarBlank,
  PiUsersThree,
  PiFunnel,
  PiCaretLeft,
  PiCaretRight,
} from 'react-icons/pi';
import {
  Controller,
  SubmitHandler,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetError,
  type UseFormSetValue,
  type UseFormWatch,
} from 'react-hook-form';
import CreatableSelect from 'react-select/creatable';
import Select from 'react-select';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Title, Text } from '@/components/ui/text';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabList, Tab, TabPanels, TabPanel } from '@/components/ui/tabs';
import {
  ModalFormTabsFooter,
  useTabStepGate,
} from '@/components/ui/modal-form-tabs';
import { useModal } from '@/app/shared/modal-views/use-modal';
import {
  couponFormValidationSchema,
  type CouponFormInput,
} from '@/utils/validators/coupon-form.schema';
import { Checkbox } from '@/components/ui/checkbox';
import Spinner from '@/components/ui/spinner';
import { useCreateCoupons, useUpdateCoupons } from '@/framework/coupons';
import { useServices } from '@/framework/services';
import { useCities } from '@/framework/cities';
import { useCountries } from '@/framework/countrues';
import { useCategories } from '@/framework/categories';
import { DatePicker } from '@/components/ui/datepicker';
import {
  COUPON_CODE_MAX,
  COUPON_DESCRIPTION_MAX,
  COUPON_FIXED_MAX,
  COUPON_NAME_MAX,
  COUPON_PERCENT_MAX,
  COUPON_TYPES,
  ELIGIBLE_USER_TYPES,
  FIRST_BOOKING_SCOPES,
  PATIENT_SEGMENT_OPTIONS,
} from '@/utils/coupon-constants';
import {
  buildCouponPayload,
  normalizeTranslatedField,
  parseCouponDate,
} from '@/utils/coupon-payload';
import type { CouponInsuranceFilter } from '@/types/coupon';
import cn from '@/utils/class-names';
import { UiString } from '@/components/ui/ui-string';

type CouponTabId = 'general' | 'schedule' | 'audience' | 'targeting';

const TABS: {
  id: CouponTabId;
  label: string;
  icon: typeof PiTicket;
}[] = [
  { id: 'general', label: 'General', icon: PiTicket },
  { id: 'schedule', label: 'Schedule', icon: PiCalendarBlank },
  { id: 'audience', label: 'Audience', icon: PiUsersThree },
  { id: 'targeting', label: 'Targeting', icon: PiFunnel },
];

const selectStyles = {
  menuPortal: (base: object) => ({ ...base, zIndex: 9999 }),
};

function useCouponLocale() {
  const { t, i18n } = useTranslation('forms');
  const ui = useUiString();
  const lang: 'en' | 'ar' = i18n.language?.startsWith('ar') ? 'ar' : 'en';
  return { t, ui, lang };
}

function useSelectProps() {
  const { ui, lang } = useCouponLocale();
  return {
    isRtl: lang === 'ar',
    noOptionsMessage: () => ui('Nothing found.'),
    loadingMessage: () => ui('Loading...'),
    menuPortalTarget:
      typeof document !== 'undefined' ? document.body : undefined,
    styles: selectStyles,
  };
}

const SEGMENT_TIER_KEYS: Record<string, string> = {
  'عادي': 'form_tier_normal',
  'فضي': 'form_tier_silver',
  'ذهبي': 'form_tier_gold',
};

const nativeSelectClassName =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900';

function CouponEnumSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  error,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  error?: string;
}) {
  const ui = useUiString();
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-900">
        <UiString value={label} />
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cn(nativeSelectClassName, error && 'border-red-500')}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {ui(opt.label)}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-sm text-red-500">{ui(error)}</p>}
    </div>
  );
}

function CouponPortalSelect({
  label,
  value,
  onChange,
  options,
  error,
  placeholder,
  isLoading,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  error?: string;
  placeholder?: string;
  isLoading?: boolean;
}) {
  const ui = useUiString();
  const selectProps = useSelectProps();
  const selected =
    options.find((o) => o.value === value) ?? null;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-900">
        <UiString value={label} />
      </label>
      <Select
        options={options}
        value={selected}
        onChange={(opt) => onChange(opt?.value ?? '')}
        isLoading={isLoading}
        placeholder={placeholder}
        {...selectProps}
      />
      {error && <p className="mt-1 text-sm text-red-500">{ui(error)}</p>}
    </div>
  );
}

const CountedInput = forwardRef<
  HTMLInputElement,
  {
    label: string;
    max: number;
    value?: string;
    error?: string;
  } & Omit<React.ComponentProps<typeof Input>, 'label' | 'error' | 'value'>
>(function CountedInput({ label, max, value, error, ...inputProps }, ref) {
  const text = value ?? '';
  const over = text.length > max;

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-gray-900"><UiString value={label} /></span>
        <span
          className={cn(
            'text-xs tabular-nums',
            over ? 'font-medium text-red-500' : 'text-gray-400'
          )}
        >
          {text.length}/{max}
        </span>
      </div>
      <Input
        {...inputProps}
        ref={ref}
        value={text}
        error={error}
        helperText={`Up to ${max} characters, including spaces`}
      />
    </div>
  );
});

function toSelectOptions(
  items: any[] | undefined,
  lang: 'en' | 'ar' = 'en'
) {
  return (
    items?.map((item) => ({
      value: item.id,
      label: resolveLocalizedName(item?.name, lang) || `#${item.id}`,
    })) ?? []
  );
}

function tabHasErrors(
  tabId: CouponTabId,
  errors: FieldErrors<CouponFormInput>
): boolean {
  switch (tabId) {
    case 'general':
      return !!(
        errors.name ||
        errors.code ||
        errors.type ||
        errors.value ||
        errors.max_discount ||
        errors.free_service_ids ||
        errors.description ||
        errors.global
      );
    case 'schedule':
      return !!(
        errors.starts_at ||
        errors.ends_at ||
        errors.max_redemptions ||
        errors.daily_limit ||
        errors.per_client_limit ||
        errors.min_order_subtotal
      );
    case 'audience':
      return !!(
        errors.eligible_user_type ||
        errors.first_booking_scope ||
        errors.first_booking_category_id
      );
    case 'targeting':
      return false;
    default:
      return false;
  }
}

function TabPanelCard({
  title,
  description,
  children,
}: {
  title: React.ReactNode;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-5 dark:border-gray-300 dark:bg-gray-100/40">
      <div className="mb-4 border-b border-gray-200 pb-3 dark:border-gray-300">
        <h5 className="text-sm font-semibold text-gray-900">
          {typeof title === 'string' ? <UiString value={title} /> : title}
        </h5>
        {description && (
          <Text className="mt-1 text-xs text-gray-500">{description}</Text>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </div>
  );
}

type FormFieldsProps = {
  register: UseFormRegister<CouponFormInput>;
  control: Control<CouponFormInput>;
  watch: UseFormWatch<CouponFormInput>;
  setValue: UseFormSetValue<CouponFormInput>;
  errors: FieldErrors<CouponFormInput>;
  serviceOptions: { value: number; label: string }[];
  cityOptions: { value: number; label: string }[];
  countryOptions: { value: number; label: string }[];
  categoryOptions: { value: string; name: string; label: string }[];
  isServicesLoading: boolean;
  isCitiesLoading: boolean;
  isCountriesLoading: boolean;
  isCategoriesLoading: boolean;
  insuranceTypes: CouponInsuranceFilter[];
  setInsuranceTypes: React.Dispatch<
    React.SetStateAction<CouponInsuranceFilter[]>
  >;
  linkedClient: boolean;
  originalCode?: string;
};

function fieldMessage(
  fieldError?: { message?: string },
  parentMessage?: string
) {
  return fieldError?.message || parentMessage;
}

function GeneralTab({
  register,
  control,
  watch,
  setValue,
  errors,
  serviceOptions,
  isServicesLoading,
  linkedClient,
  originalCode = '',
}: FormFieldsProps) {
  const ui = useUiString();
  const { t } = useCouponLocale();
  const selectProps = useSelectProps();
  const watchType = watch('type');
  const codeValue = watch('code') ?? '';
  const savedCode = originalCode.trim();
  const keepingSavedCode = Boolean(savedCode) && codeValue.trim() === savedCode;
  const isGlobal = watch('global');

  return (
    <div className="space-y-5">
      <TabPanelCard
        title="Coupon identity"
        description="Names and code shown on the coupon card"
      >
        <Controller
          control={control}
          name="name.en"
          render={({ field }) => (
            <CountedInput
              label="Coupon Name (English)"
              max={COUPON_NAME_MAX}
              name={field.name}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              error={fieldMessage(errors.name?.en, errors.name?.message)}
            />
          )}
        />
        <Controller
          control={control}
          name="name.ar"
          render={({ field }) => (
            <CountedInput
              label="Coupon Name (Arabic)"
              max={COUPON_NAME_MAX}
              name={field.name}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              error={fieldMessage(errors.name?.ar, errors.name?.message)}
            />
          )}
        />
        <Input
          label="Coupon Code"
          {...register('code')}
          error={errors.code?.message}
          placeholder={ui('SAVE20')}
          {...(codeValue.length <= COUPON_CODE_MAX
            ? { maxLength: COUPON_CODE_MAX }
            : {})}
          className="font-mono uppercase"
          helperText={
            keepingSavedCode
              ? 'Saved code stays as-is until you change it. A new code must be 1–10 letters or digits.'
              : `1–${COUPON_CODE_MAX} characters: A–Z and 0–9 only`
          }
        />
        <div className="space-y-3 sm:col-span-2">
          <Checkbox
            label="Active — coupon can be redeemed"
            checked={watch('is_active')}
            onChange={() => setValue('is_active', !watch('is_active'))}
          />
          <Checkbox
            label="Global — shown to every signed-in customer"
            checked={isGlobal}
            onChange={() => setValue('global', !isGlobal)}
          />
          <Text className="text-xs leading-5 text-gray-500">
            Audience rules such as new customers, phone, city, country,
            insurance, and segment are skipped while Global is on. A coupon
            linked to one client stays with that client. Dates, usage limits,
            minimum order, services, and first-booking rules still apply.
          </Text>
          {errors.global?.message && (
            <Text className="text-xs text-red-500">{errors.global.message}</Text>
          )}
          {linkedClient && isGlobal && (
            <Text className="text-xs leading-5 text-amber-700">
              This coupon is linked to a client, so turning Global on will not
              offer it to anyone else.
            </Text>
          )}
        </div>
      </TabPanelCard>

      <TabPanelCard
        title="Description"
        description="Optional line on the coupon card"
      >
        <Controller
          control={control}
          name="description.en"
          render={({ field }) => (
            <CountedInput
              label="Description (English)"
              max={COUPON_DESCRIPTION_MAX}
              name={field.name}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              error={fieldMessage(
                errors.description?.en,
                errors.description?.message
              )}
            />
          )}
        />
        <Controller
          control={control}
          name="description.ar"
          render={({ field }) => (
            <CountedInput
              label="Description (Arabic)"
              max={COUPON_DESCRIPTION_MAX}
              name={field.name}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              error={fieldMessage(
                errors.description?.ar,
                errors.description?.message
              )}
            />
          )}
        />
      </TabPanelCard>

      <TabPanelCard
        // Wrapped so the shared "discount"/"value" lookups don't override these.
        title={<>{t('coupon_form_discount')}</>}
        description="How the coupon reduces the order total"
      >
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <CouponEnumSelect
              label="Discount type"
              value={field.value}
              onChange={field.onChange}
              options={COUPON_TYPES}
              error={errors.type?.message}
            />
          )}
        />
        {(watchType === 'percent' || watchType === 'fixed') && (
          <Input
            label={watchType === 'percent' ? <>{t('coupon_form_value_percent')}</> : 'Value (SAR)'}
            type="number"
            step="1"
            min={1}
            max={watchType === 'percent' ? COUPON_PERCENT_MAX : COUPON_FIXED_MAX}
            {...register('value')}
            error={errors.value?.message}
            helperText={
              watchType === 'percent'
                ? `Whole number from 1 to ${COUPON_PERCENT_MAX}`
                : `Whole number from 1 to ${COUPON_FIXED_MAX}`
            }
          />
        )}
        {watchType === 'percent' && (
          <Input
            label="Max discount cap (SAR)"
            type="number"
            step="0.01"
            {...register('max_discount')}
            error={errors.max_discount?.message}
            placeholder={ui('Optional')}
          />
        )}
        {watchType === 'free_delivery' && (
          <div className="col-span-full space-y-2">
            <Text className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Free delivery applies to delivery fees. Full integration is pending
              Phase 2. This coupon can keep a value of 0.
            </Text>
            {errors.value?.message && (
              <p className="text-sm text-red-500">{ui(errors.value.message)}</p>
            )}
          </div>
        )}
        {watchType === 'free_service' && (
          <div className="col-span-full">
            <label className="mb-1.5 block text-sm font-medium text-gray-900"><UiString value="Free services" /></label>
            <Controller
              control={control}
              name="free_service_ids"
              render={({ field }) => (
                <Select
                  isMulti
                  isLoading={isServicesLoading}
                  options={serviceOptions}
                  value={serviceOptions.filter((o) =>
                    field.value?.includes(o.value)
                  )}
                  onChange={(selected) =>
                    field.onChange(
                      selected ? selected.map((s) => s.value) : []
                    )
                  }
                  {...selectProps}
                  placeholder={ui('Select services to make free')}
                />
              )}
            />
            {errors.free_service_ids && (
              <p className="mt-1 text-sm text-red-500">
                {ui(errors.free_service_ids.message ?? '')}
              </p>
            )}
            {errors.value?.message && (
              <p className="mt-1 text-sm text-red-500">{ui(errors.value.message)}</p>
            )}
            <Text className="mt-2 text-xs text-gray-500">
              A free-service coupon can keep a value of 0.
            </Text>
          </div>
        )}
      </TabPanelCard>
    </div>
  );
}

function ScheduleTab({ register, control, errors }: FormFieldsProps) {
  const { t, ui, lang } = useCouponLocale();
  const datePickerProps = {
    locale: lang === 'ar' ? ar : undefined,
    timeCaption: t('coupon_form_time'),
    // react-datepicker's arrows and time column assume an LTR layout.
    calendarClassName: '[direction:ltr]',
  };
  return (
    <div className="space-y-5">
      <TabPanelCard
        title="Validity period"
        description="Dates use Asia/Riyadh timezone on the server"
      >
        <Controller
          control={control}
          name="starts_at"
          render={({ field }) => (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-900"><UiString value="Starts at" /></label>
              <DatePicker
                selected={field.value ?? undefined}
                onChange={(date) => field.onChange(date ?? null)}
                showTimeSelect
                {...datePickerProps}
                dateFormat="yyyy-MM-dd HH:mm"
                placeholderText="No start date"
                inputProps={{ className: 'w-full' }}
              />
            </div>
          )}
        />
        <Controller
          control={control}
          name="ends_at"
          render={({ field }) => (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-900"><UiString value="Ends at" /></label>
              <DatePicker
                selected={field.value ?? undefined}
                onChange={(date) => field.onChange(date ?? null)}
                showTimeSelect
                {...datePickerProps}
                dateFormat="yyyy-MM-dd HH:mm"
                placeholderText="No end date"
                inputProps={{ className: 'w-full' }}
              />
              {errors.ends_at && (
                <p className="mt-1 text-sm text-red-500">
                  {ui(errors.ends_at.message ?? '')}
                </p>
              )}
            </div>
          )}
        />
      </TabPanelCard>

      <TabPanelCard
        title="Redemption limits"
        description="Control how often this coupon can be used"
      >
        <Input
          label="Max redemptions (total)"
          type="number"
          {...register('max_redemptions')}
          error={errors.max_redemptions?.message}
          placeholder={ui('Unlimited')}
        />
        <Input
          label="Daily limit"
          type="number"
          {...register('daily_limit')}
          error={errors.daily_limit?.message}
          placeholder={ui('Unlimited')}
        />
        <Input
          label="Per-client limit"
          type="number"
          {...register('per_client_limit')}
          error={errors.per_client_limit?.message}
        />
        <Input
          label="Min order subtotal (SAR)"
          type="number"
          step="0.01"
          {...register('min_order_subtotal')}
          error={errors.min_order_subtotal?.message}
        />
      </TabPanelCard>
    </div>
  );
}

function AudienceTab({
  control,
  watch,
  errors,
  categoryOptions,
  isCategoriesLoading,
}: FormFieldsProps) {
  const ui = useUiString();
  const watchFirstBookingScope = watch('first_booking_scope');

  return (
    <TabPanelCard
      title="Eligibility rules"
      description="Who can use this coupon"
    >
      <Controller
        control={control}
        name="eligible_user_type"
        render={({ field }) => (
          <CouponEnumSelect
            label="Eligible user type"
            value={field.value}
            onChange={field.onChange}
            options={ELIGIBLE_USER_TYPES}
            error={errors.eligible_user_type?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="first_booking_scope"
        render={({ field }) => (
          <CouponEnumSelect
            label="First booking scope"
            value={field.value}
            onChange={field.onChange}
            options={FIRST_BOOKING_SCOPES}
            error={errors.first_booking_scope?.message}
          />
        )}
      />
      {watchFirstBookingScope === 'category' && (
        <Controller
          control={control}
          name="first_booking_category_id"
          render={({ field }) => (
            <CouponPortalSelect
              label="First booking category"
              placeholder={ui('Select category')}
              options={categoryOptions.map((c) => ({
                value: c.value,
                label: c.label,
              }))}
              value={field.value ?? ''}
              onChange={field.onChange}
              error={errors.first_booking_category_id?.message}
              isLoading={isCategoriesLoading}
            />
          )}
        />
      )}
      <Text className="col-span-full text-xs text-gray-500">
        &quot;New&quot; users have no paid booking or paid market order.
        First-booking rules apply on top of user type.
      </Text>
    </TabPanelCard>
  );
}

function TargetingTab({
  control,
  serviceOptions,
  cityOptions,
  countryOptions,
  isServicesLoading,
  isCitiesLoading,
  isCountriesLoading,
  insuranceTypes,
  setInsuranceTypes,
}: FormFieldsProps) {
  const { t, ui } = useCouponLocale();
  const { t: tierT } = useTranslation('reservations');
  const selectProps = useSelectProps();
  const segmentOptions = PATIENT_SEGMENT_OPTIONS.map((o) => ({
    value: o.value,
    label: SEGMENT_TIER_KEYS[o.value] ? tierT(SEGMENT_TIER_KEYS[o.value]) : o.label,
  }));
  return (
    <div className="space-y-5">
      <TabPanelCard
        title="Location & services"
        description="Empty selections mean no restriction"
      >
        <div className="col-span-full">
          <label className="mb-1.5 block text-sm font-medium text-gray-900"><UiString value="Services" /></label>
          <Text className="mb-2 text-xs text-gray-500">
            Order must include at least one selected service
          </Text>
          <Controller
            control={control}
            name="service_ids"
            render={({ field }) => (
              <Select
                isMulti
                isLoading={isServicesLoading}
                options={serviceOptions}
                value={serviceOptions.filter((o) =>
                  field.value?.includes(o.value)
                )}
                onChange={(selected) =>
                  field.onChange(
                    selected ? selected.map((s) => s.value) : []
                  )
                }
                {...selectProps}
                placeholder={ui('All services')}
              />
            )}
          />
        </div>
        <div className="col-span-full">
          <label className="mb-1.5 block text-sm font-medium text-gray-900"><UiString value="Cities" /></label>
          <Controller
            control={control}
            name="city_ids"
            render={({ field }) => (
              <Select
                isMulti
                isLoading={isCitiesLoading}
                options={cityOptions}
                value={cityOptions.filter((o) =>
                  field.value?.includes(o.value)
                )}
                onChange={(selected) =>
                  field.onChange(
                    selected ? selected.map((s) => s.value) : []
                  )
                }
                {...selectProps}
                placeholder={ui('All cities')}
              />
            )}
          />
        </div>
        <div className="col-span-full">
          <label className="mb-1.5 block text-sm font-medium text-gray-900"><UiString value="Countries" /></label>
          <Controller
            control={control}
            name="country_ids"
            render={({ field }) => (
              <Select
                isMulti
                isLoading={isCountriesLoading}
                options={countryOptions}
                value={countryOptions.filter((o) =>
                  field.value?.includes(o.value)
                )}
                onChange={(selected) =>
                  field.onChange(
                    selected ? selected.map((s) => s.value) : []
                  )
                }
                {...selectProps}
                placeholder={ui('All countries')}
              />
            )}
          />
        </div>
      </TabPanelCard>

      <TabPanelCard
        title="Customer filters"
        description="Restrict by phone, tier, or insurance"
      >
        <div className="col-span-full">
          <label className="mb-1.5 block text-sm font-medium text-gray-900"><UiString value="Phone whitelist" /></label>
          <Controller
            control={control}
            name="phone_numbers"
            render={({ field }) => (
              <CreatableSelect
                isMulti
                value={field.value?.map((phone: string) => ({
                  value: phone,
                  label: phone,
                }))}
                onChange={(selected) =>
                  field.onChange(
                    selected ? selected.map((s) => s.value) : []
                  )
                }
                placeholder={ui('Type a number and press Enter')}
                formatCreateLabel={(phone) => t('coupon_form_add_phone', { phone })}
                {...selectProps}
              />
            )}
          />
        </div>
        <div className="col-span-full">
          <label className="mb-1.5 block text-sm font-medium text-gray-900"><UiString value="Patient segments" /></label>
          <Controller
            control={control}
            name="patient_segments"
            render={({ field }) => (
              <Select
                isMulti
                options={segmentOptions}
                value={segmentOptions.filter((o) =>
                  field.value?.includes(o.value)
                )}
                onChange={(selected) =>
                  field.onChange(
                    selected ? selected.map((s) => s.value) : []
                  )
                }
                {...selectProps}
                placeholder={ui('All segments')}
              />
            )}
          />
        </div>
        <div className="col-span-full space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-900"><UiString value="Insurance filters" /></label>
              <Text className="text-xs text-gray-500">
                Match by insurance ID and/or company name
              </Text>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setInsuranceTypes((rows) => [
                  ...rows,
                  { insurance_id: null, insurance_company: '' },
                ])
              }
            >
              <PiPlusBold className="me-1 h-3.5 w-3.5" />
              {ui('Add')}
            </Button>
          </div>
          {insuranceTypes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 px-4 py-6 text-center">
              <Text className="text-sm text-gray-500">
                No insurance filters — all insurance types allowed
              </Text>
            </div>
          ) : (
            insuranceTypes.map((row, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-lg border border-gray-200 bg-white p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <Input
                  label="Insurance ID"
                  type="number"
                  value={row.insurance_id ?? ''}
                  onChange={(e) => {
                    const next = [...insuranceTypes];
                    next[index] = {
                      ...next[index],
                      insurance_id: e.target.value
                        ? Number(e.target.value)
                        : null,
                    };
                    setInsuranceTypes(next);
                  }}
                />
                <Input
                  label="Insurance company"
                  value={row.insurance_company ?? ''}
                  onChange={(e) => {
                    const next = [...insuranceTypes];
                    next[index] = {
                      ...next[index],
                      insurance_company: e.target.value,
                    };
                    setInsuranceTypes(next);
                  }}
                  placeholder={ui('Optional')}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="self-end"
                  aria-label={ui('Remove')}
                  onClick={() =>
                    setInsuranceTypes((rows) =>
                      rows.filter((_, i) => i !== index)
                    )
                  }
                >
                  <PiTrashBold className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </TabPanelCard>
    </div>
  );
}

export default function CreateOrUpdateCoupon({
  initValues,
  onCreated,
}: {
  initValues?: any;
  /** Called after a successful create with the API coupon payload (when available). */
  onCreated?: (coupon: any) => void;
}) {
  const { closeModal } = useModal();
  const { mutate: createCoupon, isPending: isCreating } = useCreateCoupons();
  const { mutate: updateCoupon, isPending: isUpdating } = useUpdateCoupons();
  const { data: servicesData, isLoading: isServicesLoading } = useServices('');
  const { data: citiesData, isLoading: isCitiesLoading } = useCities('');
  const { data: countriesData, isLoading: isCountriesLoading } =
    useCountries('');
  const { data: categoriesData, isLoading: isCategoriesLoading } =
    useCategories('');
  const { t, ui, lang } = useCouponLocale();
  const [activeTab, setActiveTab] = useState(0);
  const stepGate = useTabStepGate({
    enabled: !initValues,
    tabs: TABS,
    tabHasErrors,
    activeTab,
    setActiveTab,
  });
  const [insuranceTypes, setInsuranceTypes] = useState<CouponInsuranceFilter[]>(
    initValues?.insurance_types?.length
      ? initValues.insurance_types.map((row: CouponInsuranceFilter) => ({
          insurance_id: row.insurance_id ?? null,
          insurance_company: row.insurance_company ?? '',
        }))
      : []
  );

  const serviceOptions = useMemo(
    () => toSelectOptions(servicesData?.data, lang),
    [servicesData?.data, lang]
  );
  const cityOptions = useMemo(
    () => toSelectOptions(citiesData?.data, lang),
    [citiesData?.data, lang]
  );
  const countryOptions = useMemo(
    () => toSelectOptions(countriesData?.data, lang),
    [countriesData?.data, lang]
  );
  const categoryOptions = useMemo(
    () =>
      (categoriesData?.data ?? []).map((c: any) => {
        const name =
          resolveLocalizedName(c?.name, lang) ||
          t('coupon_form_category_fallback', { id: c.id });
        return { value: String(c.id), name, label: name };
      }),
    [categoriesData?.data, lang, t]
  );

  const formMethodsRef = useRef<{
    setError: UseFormSetError<CouponFormInput>;
  } | null>(null);

  const onInvalid = (formErrors: FieldErrors<CouponFormInput>) => {
    const index = TABS.findIndex((tab) => tabHasErrors(tab.id, formErrors));
    if (index >= 0) setActiveTab(index);
  };

  const onSubmit: SubmitHandler<CouponFormInput> = (data) => {
    const payload = buildCouponPayload(
      {
        ...data,
        description: normalizeTranslatedField(data.description),
      },
      insuranceTypes
    );

    const showServerErrors = (error: unknown) => {
      const setError = formMethodsRef.current?.setError;
      const serverErrors = (
        error as { response?: { data?: { errors?: Record<string, unknown> } } }
      )?.response?.data?.errors;
      if (!setError || !serverErrors || typeof serverErrors !== 'object') return;

      let firstKey = '';
      Object.entries(serverErrors).forEach(([key, messages]) => {
        const message = Array.isArray(messages)
          ? messages.find((item) => typeof item === 'string')
          : messages;
        if (typeof message !== 'string' || !message) return;
        if (!firstKey) firstKey = key;
        setError(key as never, { type: 'server', message });
      });

      if (!firstKey) return;
      const root = firstKey.split('.')[0] as keyof CouponFormInput;
      const index = TABS.findIndex((tab) =>
        tabHasErrors(tab.id, { [root]: { message: 'server' } } as FieldErrors<CouponFormInput>)
      );
      if (index >= 0) setActiveTab(index);
    };

    if (initValues?.id) {
      const previousGlobal = initValues.global === true;
      if (payload.global === previousGlobal) {
        delete payload.global;
      }
      const originalCode =
        initValues.code == null ? '' : String(initValues.code).trim();
      if (originalCode && String(data.code).trim() === originalCode) {
        delete payload.code;
      }
      updateCoupon(
        { coupon_id: initValues.id, ...payload },
        { onError: showServerErrors }
      );
    } else {
      createCoupon(payload, {
        onError: showServerErrors,
        onSuccess: (response: any) => {
          const coupon = response?.data ?? response;
          if (coupon?.id) onCreated?.(coupon);
        },
      });
    }
  };

  const isDropdownLoading =
    isServicesLoading ||
    isCitiesLoading ||
    isCountriesLoading ||
    isCategoriesLoading;

  const goToTab = (index: number) => {
    setActiveTab(Math.max(0, Math.min(TABS.length - 1, index)));
  };

  if (isCreating || isUpdating) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <Form<CouponFormInput>
      onSubmit={onSubmit}
      onInvalid={onInvalid}
      validationSchema={couponFormValidationSchema(initValues?.code)}
      useFormProps={{
        shouldUnregister: false,
        defaultValues: {
          name: {
            en: initValues?.name?.en || '',
            ar: initValues?.name?.ar || '',
          },
          description: normalizeTranslatedField(initValues?.description),
          code: initValues?.code || '',
          type: initValues?.type || 'percent',
          value: initValues?.value != null ? String(initValues.value) : '',
          max_discount:
            initValues?.max_discount != null
              ? String(initValues.max_discount)
              : '',
          starts_at: parseCouponDate(initValues?.starts_at),
          ends_at: parseCouponDate(initValues?.ends_at),
          max_redemptions:
            initValues?.max_redemptions != null
              ? String(initValues.max_redemptions)
              : '',
          daily_limit:
            initValues?.daily_limit != null
              ? String(initValues.daily_limit)
              : '',
          per_client_limit:
            initValues?.per_client_limit != null
              ? String(initValues.per_client_limit)
              : '1',
          min_order_subtotal:
            initValues?.min_order_subtotal != null
              ? String(initValues.min_order_subtotal)
              : '0',
          eligible_user_type: initValues?.eligible_user_type || 'any',
          first_booking_scope: initValues?.first_booking_scope || 'none',
          first_booking_category_id: initValues?.first_booking_category_id
            ? String(initValues.first_booking_category_id)
            : '',
          is_active: initValues?.is_active !== false,
          global: initValues?.global === true,
          service_ids: initValues?.service_ids ?? [],
          free_service_ids: initValues?.free_service_ids ?? [],
          city_ids: initValues?.city_ids ?? [],
          country_ids: initValues?.country_ids ?? [],
          phone_numbers: initValues?.phone_numbers ?? [],
          insurance_types: initValues?.insurance_types ?? [],
          patient_segments: initValues?.patient_segments ?? [],
        },
      }}
      className="flex h-[92vh] max-h-[92vh] flex-col overflow-hidden"
    >
      {({ register, control, watch, setValue, setError, formState: { errors } }) => {
        formMethodsRef.current = { setError };
        const fieldProps: FormFieldsProps = {
          register,
          control,
          watch,
          setValue,
          errors,
          serviceOptions,
          cityOptions,
          countryOptions,
          categoryOptions,
          isServicesLoading,
          isCitiesLoading,
          isCountriesLoading,
          isCategoriesLoading,
          insuranceTypes,
          setInsuranceTypes,
          linkedClient: Boolean(initValues?.client_id),
          originalCode:
            initValues?.code == null ? '' : String(initValues.code),
        };

        const isActive = watch('is_active');
        const isGlobal = watch('global');
        const codePreview = watch('code');

        return (
          <>
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] shadow">
                  <PiTicket className="h-5 w-5 text-white" />
                </div>
                <div>
                  <Title as="h4" className="text-lg font-bold text-gray-900">
                    <UiString value={initValues?.id ? 'Update Coupon' : 'Create Coupon'} />
                  </Title>
                  <div className="mt-0.5 flex items-center gap-2">
                    {codePreview && (
                      <span className="font-mono text-xs text-gray-400">
                        {codePreview.toUpperCase()}
                      </span>
                    )}
                    <Badge color={isActive ? 'success' : 'danger'}>
                      <UiString value={isActive ? 'Active' : 'Inactive'} />
                    </Badge>
                    {isGlobal && <Badge color="info">Global</Badge>}
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={closeModal}
                aria-label={ui('Close')}
                className="shrink-0 rounded-lg border-gray-200 text-gray-500 hover:border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
              >
                <PiXBold className="h-5 w-5" />
              </Button>
            </div>

            {/* Tabs */}
            <Tabs
              selectedIndex={activeTab}
              onChange={stepGate.enabled ? stepGate.onTabChange : setActiveTab}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="shrink-0 border-b border-gray-200 bg-white px-6">
                <TabList className="inline-flex w-full justify-start gap-1 border-0 p-0">
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const hasError = tabHasErrors(tab.id, errors);
                    return (
                      <Tab
                        key={tab.id}
                        disabled={stepGate.enabled && tab.id !== TABS[activeTab].id}
                        className={({ selected }) =>
                          cn(
                            'relative flex items-center gap-2 rounded-t-lg px-4 py-3 text-sm font-medium outline-none transition-all',
                            selected
                              ? 'border-b-2 border-[#143087] bg-blue-50/60 text-[#143087]'
                              : stepGate.enabled
                                ? 'cursor-not-allowed text-gray-400'
                                : 'text-gray-600 hover:bg-blue-50/40 hover:text-[#143087]'
                          )
                        }
                      >
                        <Icon className="h-4 w-4" />
                        {tab.id === 'schedule'
                          ? t('coupon_form_tab_schedule')
                          : ui(tab.label)}
                        {hasError && (
                          <span className="absolute right-1 top-2 h-2 w-2 rounded-full bg-red-500" />
                        )}
                      </Tab>
                    );
                  })}
                </TabList>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                <TabPanels>
                  <TabPanel unmount={false} className="outline-none">
                    <GeneralTab {...fieldProps} />
                  </TabPanel>
                  <TabPanel unmount={false} className="outline-none">
                    <ScheduleTab {...fieldProps} />
                  </TabPanel>
                  <TabPanel unmount={false} className="outline-none">
                    <AudienceTab {...fieldProps} />
                  </TabPanel>
                  <TabPanel unmount={false} className="outline-none">
                    <TargetingTab {...fieldProps} />
                  </TabPanel>
                </TabPanels>

                {isDropdownLoading && (
                  <Text className="mt-3 text-center text-xs text-gray-500">
                    Loading filter options…
                  </Text>
                )}
              </div>
            </Tabs>

            {/* Footer */}
            <ModalFormTabsFooter
              activeTab={activeTab}
              tabCount={TABS.length}
              onPrev={() => goToTab(activeTab - 1)}
              onNext={() => goToTab(activeTab + 1)}
              gate={stepGate}
              onCancel={closeModal}
              isLoading={isCreating || isUpdating}
              submitLabel={initValues?.id ? 'Save changes' : 'Create coupon'}
            />
          </>
        );
      }}
    </Form>
  );
}
