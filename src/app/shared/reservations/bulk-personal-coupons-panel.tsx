'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Select, { type InputActionMeta, type StylesConfig } from 'react-select';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { ar } from 'date-fns/locale';
import i18n from '@/lib/i18n';
import { signOut } from 'next-auth/react';
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
} from '@floating-ui/react';
import { PiCalendarBlank, PiTicket, PiXBold } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/datepicker';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Text, Title } from '@/components/ui/text';
import { useCreateBulkPersonalCoupons } from '@/framework/coupons';
import { usePatients } from '@/framework/patients';
import { getLocale } from '@/framework/utils/get-token';
import type {
  BulkPersonalCouponData,
  BulkPersonalCouponRequest,
  BulkPersonalDiscountType,
  BulkPersonalNotificationChannel,
} from '@/types/bulk-personal-coupon';
import { setAuthCredentials } from '@/utils/auth-utils';
import { getLocaleFromPathname } from '@/lib/locale';
import {
  getReservationPatientName,
  resolveLocalizedName,
} from '@/utils/resolve-localized-name';

const MAX_CUSTOMERS = 200;
const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;

const CHANNELS: BulkPersonalNotificationChannel[] = [
  'push_notification',
  'sms',
  'whatsapp',
];

// Stable default so the seeding effect doesn't re-run on every render.
const EMPTY_ROWS: any[] = [];

export function personalCouponsT(key: string, options?: Record<string, unknown>) {
  return String(i18n.t(key, { ...options, ns: 'personal-coupons' }));
}

type Customer = {
  id: number;
  name: string;
  mobile: string;
  email: string;
};

type CustomerOption = Customer & {
  value: number;
  label: string;
};

type Person = {
  id: number;
  name?: { en?: string; ar?: string } | string | null;
  mobile?: string | null;
  phone?: string | null;
  email?: string | null;
};

type FieldErrors = Partial<
  Record<'customer_ids' | 'discount' | 'discount_type' | 'discount_value' | 'expires_at' | 'channels', string>
>;

const selectStyles: StylesConfig<CustomerOption, true> = {
  control: (base, state) => ({
    ...base,
    minHeight: 42,
    borderRadius: 8,
    borderColor: state.isFocused ? '#111827' : '#e5e7eb',
    boxShadow: state.isFocused ? '0 0 0 1px #111827' : 'none',
    '&:hover': { borderColor: state.isFocused ? '#111827' : '#d1d5db' },
  }),
  valueContainer: (base) => ({
    ...base,
    gap: 4,
    padding: '4px 8px',
  }),
  multiValue: (base) => ({
    ...base,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
  }),
  multiValueLabel: (base) => ({
    ...base,
    fontSize: 13,
    color: '#111827',
  }),
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
};

function dashboardLocale(): 'en' | 'ar' {
  return getLocale() === 'ar' ? 'ar' : 'en';
}

function personToCustomer(item: Person, locale: 'en' | 'ar'): Customer {
  const name = resolveLocalizedName(item.name, locale);
  return {
    id: Number(item.id),
    name,
    mobile: String(item.mobile || item.phone || '').trim(),
    email: String(item.email || '').trim(),
  };
}

function toOption(customer: Customer): CustomerOption {
  return {
    ...customer,
    value: customer.id,
    label:
      customer.name ||
      personalCouponsT('pc_customer_fallback', { id: customer.id }),
  };
}

function customersFromClientRows(rows: any[], locale: 'en' | 'ar') {
  const byId = new Map<number, Customer>();

  for (const row of rows) {
    const id = Number(row?.id);
    if (!Number.isFinite(id) || id <= 0 || byId.has(id)) continue;
    byId.set(id, personToCustomer({ ...row, id }, locale));
  }

  return { customers: Array.from(byId.values()), guestsWithoutAccount: 0 };
}

function customersFromReservations(rows: any[], locale: 'en' | 'ar') {
  const byId = new Map<number, Customer>();
  let guestsWithoutAccount = 0;

  for (const row of rows) {
    const rawId = row?.patient?.id ?? row?.client?.id ?? row?.client_id;
    const id = Number(rawId);
    if (!Number.isFinite(id) || id <= 0) {
      guestsWithoutAccount += 1;
      continue;
    }
    if (byId.has(id)) continue;

    const name =
      resolveLocalizedName(row?.patient?.name ?? row?.client?.name, locale) ||
      getReservationPatientName(row);
    const mobile = String(
      row?.patient?.mobile ?? row?.client?.mobile ?? row?.patient?.phone ?? ''
    ).trim();
    const email = String(row?.patient?.email ?? row?.client?.email ?? '').trim();

    byId.set(id, {
      id,
      name: name && name !== '—' ? name : '',
      mobile,
      email,
    });
  }

  return { customers: Array.from(byId.values()), guestsWithoutAccount };
}

function pad2(value: number) {
  return String(value).padStart(2, '0');
}

function pickerWallClockToRiyadhIso(date: Date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}+03:00`;
}

function formatExpiresAt(date: Date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function ExpiresAtPicker({
  value,
  onChange,
  disabled,
}: {
  value: Date | null;
  onChange: (date: Date | null) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles } = useFloating({
    open,
    strategy: 'fixed',
    placement: 'bottom-start',
    middleware: [
      offset(8),
      flip({ padding: 16, fallbackPlacements: ['top-start', 'bottom-end', 'top-end'] }),
      shift({ padding: 16 }),
    ],
    whileElementsMounted: autoUpdate,
  });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (refs.domReference.current?.contains(target)) return;
      if (refs.floating.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, refs.domReference, refs.floating]);

  return (
    <div
      ref={refs.setReference}
      className="relative"
      onClick={() => {
        if (!disabled) setOpen(true);
      }}
    >
      <Input
        readOnly
        value={value ? formatExpiresAt(value) : ''}
        placeholder="2026-10-15 23:59"
        disabled={disabled}
        prefix={<PiCalendarBlank className="h-5 w-5 text-gray-500" />}
        inputClassName="cursor-pointer"
        onFocus={() => {
          if (!disabled) setOpen(true);
        }}
      />
      {open ? (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            data-floating-datepicker=""
            // react-datepicker's arrows and time column assume an LTR layout.
            dir="ltr"
            style={{ ...floatingStyles, zIndex: 100000 }}
            className="z-[100000] overflow-visible rounded-md border border-gray-200 bg-white p-1 shadow-xl dark:border-gray-600 dark:bg-gray-100"
            onMouseDown={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <DatePicker
              inline
              selected={value ?? undefined}
              onChange={(date) => {
                const next = Array.isArray(date) ? date[0] : date;
                onChange(next ?? null);
              }}
              showTimeSelect
              locale={dashboardLocale() === 'ar' ? ar : undefined}
              timeCaption={personalCouponsT('pc_time')}
              timeIntervals={1}
              dateFormat="yyyy-MM-dd HH:mm"
              minDate={new Date()}
              disabled={disabled}
              shouldCloseOnSelect={false}
              calendarClassName="!shadow-none !border-0"
            />
          </div>
        </FloatingPortal>
      ) : null}
    </div>
  );
}

function riyadhInstantMs(date: Date) {
  return (
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds()
    ) - RIYADH_OFFSET_MS
  );
}

function useDebouncedValue(value: string, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function collectChannelCounts(data: BulkPersonalCouponData) {
  let failed = 0;
  let skipped = 0;
  for (const customer of data.customers) {
    for (const status of Object.values(customer.notifications ?? {})) {
      if (status === 'failed') failed += 1;
      if (status === 'skipped') skipped += 1;
    }
  }
  return { failed, skipped };
}

function validationMessages(error: unknown): Record<string, string[]> {
  const errors = (error as { response?: { data?: { errors?: unknown } } })?.response
    ?.data?.errors;
  if (!errors || typeof errors !== 'object') return {};
  return errors as Record<string, string[]>;
}

function firstMatchingError(
  errors: Record<string, string[]>,
  prefixes: string[]
) {
  for (const prefix of prefixes) {
    if (errors[prefix]?.[0]) return errors[prefix][0];
  }
  for (const [key, messages] of Object.entries(errors)) {
    if (
      prefixes.some((prefix) => key === prefix || key.startsWith(`${prefix}.`)) &&
      messages?.[0]
    ) {
      return messages[0];
    }
  }
  return undefined;
}

async function redirectToLogin() {
  setAuthCredentials('');
  localStorage.removeItem('permissions');
  await signOut({ redirect: false });
  window.location.assign(`/${getLocaleFromPathname(window.location.pathname)}/auth/login`);
}

function seedCustomers(reservations: any[], clients: any[], locale: 'en' | 'ar') {
  if (clients.length > 0) return customersFromClientRows(clients, locale);
  return customersFromReservations(reservations, locale);
}

export default function BulkPersonalCouponsForm({
  reservations = EMPTY_ROWS,
  clients = EMPTY_ROWS,
}: {
  reservations?: any[];
  clients?: any[];
}) {
  const { t } = useTranslation('personal-coupons');
  const locale = dashboardLocale();
  const { closeModal } = useModal();
  const { mutateAsync } = useCreateBulkPersonalCoupons();
  const submittingRef = useRef(false);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);
  const [page, setPage] = useState(1);
  const [listed, setListed] = useState<CustomerOption[]>([]);
  const [selected, setSelected] = useState<Customer[]>(() =>
    seedCustomers(reservations, clients, dashboardLocale()).customers.slice(0, MAX_CUSTOMERS)
  );
  const [discountType, setDiscountType] =
    useState<BulkPersonalDiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('20');
  const [hasExpiration, setHasExpiration] = useState(false);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [channels, setChannels] = useState<BulkPersonalNotificationChannel[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clientQuery = useMemo(() => {
    const params = new URLSearchParams();
    params.set('limit', '20');
    params.set('page', String(page));
    if (debouncedSearch) params.set('name', debouncedSearch);
    return params.toString();
  }, [debouncedSearch, page]);

  const {
    data: clientsData,
    isFetching: clientsLoading,
    isError: clientsError,
  } = usePatients(clientQuery);

  useEffect(() => {
    const rows = ((clientsData?.data ?? []) as Person[]).map((item) =>
      toOption(personToCustomer(item, locale))
    );
    setListed((prev) => {
      if (page === 1) return rows;
      const seen = new Set(prev.map((item) => item.value));
      return [...prev, ...rows.filter((item) => !seen.has(item.value))];
    });
  }, [clientsData, page, locale]);

  const lastPage = Number(clientsData?.meta?.last_page ?? 1);
  const totalClients = Number(clientsData?.meta?.total ?? listed.length);
  const selectedOptions = selected.map(toOption);
  const missingMobile = selected.filter((customer) => !customer.mobile);
  const wantsPhoneChannel =
    channels.includes('sms') || channels.includes('whatsapp');

  useEffect(() => {
    const { customers, guestsWithoutAccount } = seedCustomers(
      reservations,
      clients,
      locale
    );
    if (guestsWithoutAccount > 0) {
      toast(
        personalCouponsT(
          guestsWithoutAccount === 1 ? 'pc_skipped_guests_one' : 'pc_skipped_guests_many',
          { total: guestsWithoutAccount }
        )
      );
    }
    if (customers.length > MAX_CUSTOMERS) {
      toast.error(personalCouponsT('pc_limit_truncated'));
    }
  }, [clients, locale, reservations]);

  const onSearchChange = (input: string, meta: InputActionMeta) => {
    if (meta.action !== 'input-change') return input;
    setPage(1);
    setSearchInput(input);
    return input;
  };

  const updateSelected = (next: readonly CustomerOption[] | null) => {
    const items = [...(next ?? [])];
    if (items.length > MAX_CUSTOMERS) {
      setSelected(items.slice(0, MAX_CUSTOMERS));
      setFieldErrors((prev) => ({
        ...prev,
        customer_ids: t('pc_err_max_customers'),
      }));
      return;
    }
    setSelected(
      items.map((item) => ({
        id: item.id,
        name: item.name,
        mobile: item.mobile,
        email: item.email,
      }))
    );
    setFieldErrors((prev) => ({ ...prev, customer_ids: undefined }));
  };

  const toggleChannel = (channel: BulkPersonalNotificationChannel) => {
    setChannels((prev) =>
      prev.includes(channel)
        ? prev.filter((item) => item !== channel)
        : [...prev, channel]
    );
    setFieldErrors((prev) => ({ ...prev, channels: undefined }));
  };

  const validate = (): BulkPersonalCouponRequest | null => {
    const errors: FieldErrors = {};
    const uniqueIds = Array.from(new Set(selected.map((customer) => customer.id)));

    if (uniqueIds.length < 1) {
      errors.customer_ids = t('pc_err_customer_required');
    } else if (uniqueIds.length > MAX_CUSTOMERS) {
      errors.customer_ids = t('pc_err_max_customers');
    }

    const discountValueNumber = Number(discountValue);
    if (!Number.isFinite(discountValueNumber)) {
      errors.discount_value = t('pc_err_discount_required');
    } else if (discountType === 'percentage' || discountType === 'percent') {
      if (discountValueNumber < 1 || discountValueNumber > 100) {
        errors.discount_value = t('pc_err_percentage_range');
      }
    } else if (discountValueNumber < 0.01) {
      errors.discount_value = t('pc_err_fixed_min');
    }

    if (hasExpiration) {
      if (!expiresAt) {
        errors.expires_at = t('pc_err_expiry_required');
      } else if (riyadhInstantMs(expiresAt) <= Date.now()) {
        errors.expires_at = t('pc_err_expiry_future');
      }
    }

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return null;

    const payload: BulkPersonalCouponRequest = {
      customer_ids: uniqueIds,
      create_coupon: true,
      has_expiration: hasExpiration,
      notification_channels: channels,
      discount: {
        type: discountType,
        value: discountValueNumber,
      },
    };

    if (hasExpiration && expiresAt) {
      payload.expires_at = pickerWallClockToRiyadhIso(expiresAt);
    }

    return payload;
  };

  const onSubmit = async () => {
    if (submittingRef.current) return;
    setFormError('');
    const payload = validate();
    if (!payload) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const response = await mutateAsync(payload);
      const data = response.data;
      const issues = collectChannelCounts(data);
      if (!data.success) {
        toast.error(t('pc_some_failed'));
      } else if (issues.failed > 0 || issues.skipped > 0) {
        toast(t('pc_created_with_issues'));
      } else {
        toast.success(t('pc_created'));
      }
      closeModal();
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        toast.error(t('pc_err_session'));
        await redirectToLogin();
        return;
      }
      if (status === 403) {
        const message = t('pc_err_permission');
        setFormError(message);
        toast.error(message);
        return;
      }
      if (status === 422) {
        const apiErrors = validationMessages(error);
        setFieldErrors({
          customer_ids: firstMatchingError(apiErrors, ['customer_ids']),
          discount: firstMatchingError(apiErrors, ['discount']),
          discount_type: firstMatchingError(apiErrors, ['discount.type']),
          discount_value: firstMatchingError(apiErrors, ['discount.value']),
          expires_at: firstMatchingError(apiErrors, ['expires_at', 'has_expiration']),
          channels: firstMatchingError(apiErrors, ['notification_channels']),
        });
        setFormError(
          (error as Error)?.message || t('pc_err_invalid')
        );
        return;
      }
      const message = (error as Error)?.message || t('pc_err_request');
      setFormError(message);
      toast.error(message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <section className="relative flex max-h-[85vh] flex-col overflow-hidden bg-white">
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-6 py-4">
        <div>
          <div className="flex items-center gap-2">
            <PiTicket className="h-5 w-5 text-gray-700" />
            <Title as="h3" className="text-base font-semibold text-gray-900">
              {t('pc_title')}
            </Title>
          </div>
          <Text className="mt-1 max-w-3xl text-sm text-gray-500">
            {t('pc_description')}
          </Text>
        </div>
        <div className="flex items-center gap-3">
          <Text className="whitespace-nowrap text-sm text-gray-500">
            {t('pc_selected', { selected: selected.length, max: MAX_CUSTOMERS })}
          </Text>
          <Button variant="text" aria-label={t('pc_close')} onClick={closeModal} className="shrink-0" disabled={isSubmitting}>
            <PiXBold className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto px-6 py-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-900">
            {t('pc_customers')}
          </label>
          <Select
            isMulti
            isRtl={locale === 'ar'}
            isLoading={clientsLoading}
            options={listed}
            value={selectedOptions}
            onChange={updateSelected}
            onInputChange={onSearchChange}
            filterOption={() => true}
            placeholder={t('pc_search_placeholder')}
            loadingMessage={() => t('pc_loading')}
            noOptionsMessage={() =>
              clientsError
                ? t('pc_load_error')
                : searchInput.trim()
                  ? t('pc_no_customers')
                  : t('pc_type_to_search')
            }
            formatOptionLabel={(option, { context }) =>
              context === 'value' ? (
                option.label
              ) : (
                <span className="flex flex-col">
                  <span className="text-sm text-gray-900">{option.label}</span>
                  <span className="text-xs text-gray-500">
                    <bdi>{option.mobile || t('pc_no_mobile')}</bdi>
                    {option.email ? ` · ${option.email}` : ''}
                  </span>
                </span>
              )
            }
            menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
            styles={selectStyles}
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            {clientsError ? (
              <Text className="text-sm text-red-500">
                {t('pc_load_error_permission')}
              </Text>
            ) : (
              <Text className="text-xs text-gray-500">
                {totalClients > listed.length
                  ? t('pc_showing', { shown: listed.length, total: totalClients })
                  : t('pc_search_hint')}
              </Text>
            )}
            {page < lastPage ? (
              <Button
                type="button"
                size="sm"
                variant="text"
                disabled={clientsLoading}
                onClick={() => setPage((current) => current + 1)}
              >
                {t('pc_load_more')}
              </Button>
            ) : null}
          </div>
          {fieldErrors.customer_ids ? (
            <p className="mt-1 text-sm text-red-500">{fieldErrors.customer_ids}</p>
          ) : null}
          {wantsPhoneChannel && missingMobile.length > 0 ? (
            <p className="mt-2 text-sm text-amber-700">
              {t(
                missingMobile.length === 1 ? 'pc_missing_mobile_one' : 'pc_missing_mobile_many',
                { total: missingMobile.length }
              )}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 @md:grid-cols-2">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-gray-900">
              {t('pc_discount_type')}
            </legend>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-800">
                <input
                  type="radio"
                  name="bulk-discount-type"
                  checked={discountType === 'percentage'}
                  onChange={() => setDiscountType('percentage')}
                  disabled={isSubmitting}
                />
                {t('pc_percentage')}
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-800">
                <input
                  type="radio"
                  name="bulk-discount-type"
                  checked={discountType === 'fixed'}
                  onChange={() => setDiscountType('fixed')}
                  disabled={isSubmitting}
                />
                {t('pc_fixed')}
              </label>
            </div>
            {fieldErrors.discount_type ? (
              <p className="mt-1 text-sm text-red-500">{fieldErrors.discount_type}</p>
            ) : null}
            {fieldErrors.discount ? (
              <p className="mt-1 text-sm text-red-500">{fieldErrors.discount}</p>
            ) : null}
          </fieldset>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-900">
              {t('pc_discount_value')}
            </label>
            <Input
              type="number"
              min={discountType === 'fixed' ? 0.01 : 1}
              max={discountType === 'percentage' ? 100 : undefined}
              step={discountType === 'fixed' ? 0.01 : 1}
              value={discountValue}
              disabled={isSubmitting}
              onChange={(event) => {
                setDiscountValue(event.target.value);
                setFieldErrors((prev) => ({
                  ...prev,
                  discount_value: undefined,
                  discount: undefined,
                }));
              }}
            />
            {fieldErrors.discount_value ? (
              <p className="mt-1 text-sm text-red-500">{fieldErrors.discount_value}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Switch
              checked={hasExpiration}
              onChange={(event) => {
                const enabled = event.target.checked;
                setHasExpiration(enabled);
                if (enabled && !expiresAt) {
                  const next = new Date();
                  next.setDate(next.getDate() + 1);
                  next.setHours(23, 59, 0, 0);
                  setExpiresAt(next);
                }
                setFieldErrors((prev) => ({ ...prev, expires_at: undefined }));
              }}
              disabled={isSubmitting}
            />
            <div>
              <Text className="text-sm font-medium text-gray-900">{t('pc_expiration')}</Text>
              <Text className="text-xs text-gray-500">
                {t('pc_expiration_hint')}
              </Text>
            </div>
          </div>
          {hasExpiration ? (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-900">
                {t('pc_expires_at')}
              </label>
              <ExpiresAtPicker
                value={expiresAt}
                disabled={isSubmitting}
                onChange={(next) => {
                  setExpiresAt(next);
                  setFieldErrors((prev) => ({ ...prev, expires_at: undefined }));
                }}
              />
              <Text className="mt-1 text-xs text-gray-500">
                {t('pc_timezone_hint')}
              </Text>
              {fieldErrors.expires_at ? (
                <p className="mt-1 text-sm text-red-500">{fieldErrors.expires_at}</p>
              ) : null}
            </div>
          ) : null}
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-gray-900">
            {t('pc_channels')}
          </legend>
          <Text className="mb-2 text-xs text-gray-500">
            {t('pc_channels_hint')}
          </Text>
          <div className="flex flex-wrap gap-4">
            {CHANNELS.map((channel) => (
              <Checkbox
                key={channel}
                label={t(`pc_channel_${channel}`)}
                checked={channels.includes(channel)}
                disabled={isSubmitting}
                onChange={() => toggleChannel(channel)}
              />
            ))}
          </div>
          {fieldErrors.channels ? (
            <p className="mt-1 text-sm text-red-500">{fieldErrors.channels}</p>
          ) : null}
        </fieldset>

        {formError ? (
          <p className="text-sm text-red-500">{formError}</p>
        ) : null}

        <div>
          <Button type="button" isLoading={isSubmitting} onClick={onSubmit}>
            {t('pc_submit')}
          </Button>
        </div>
      </div>
    </section>
  );
}
