'use client';

import { identityTypeLabel, normalizeIdentityNumber } from '@/utils/identity';
import { useEffect, useMemo, useState } from 'react';
import {
  PiXBold,
  PiUser,
  PiCalendarCheck,
  PiCurrencyDollar,
  PiMapPin,
  PiNotePencil,
  PiClock,
  PiReceipt,
  PiSealCheck,
  PiFilePdf,
} from 'react-icons/pi';
import { useTranslation } from 'react-i18next';
import { UiString } from '@/components/ui/ui-string';
import LookupDetails from '@/app/shared/customer-lookup/lookup-details';
import { useUiString } from '@/hooks/use-ui-string';
import { Title, Text } from '@/components/ui/text';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, modalTooltipClassName } from '@/components/ui/tooltip';
import cn from '@/utils/class-names';
import ConfirmCashPaymentModal from './confirm-cash-payment-modal';
import client from '@/framework/utils';
import { useServices } from '@/framework/services';
import { useCategories } from '@/framework/categories';
import toast from 'react-hot-toast';
import ChatSolidIcon from '@/components/icons/chat-solid';
import { formatStatusReasonLabel } from '@/config/dashboard-enums';
import { describeActualPaymentMethod } from '@/utils/actual-payment-method';

import {
  getReservationPatientName,
  resolveLocalizedNameOrFallback,
} from '@/utils/resolve-localized-name';
import { reservationRelationLabel, asRecordList, catalogNameMap } from './reservation-relations';
import {
  canConfirmCashPayment,
  getConfirmCashPaymentDisabledReason,
  getPaymentStatusBadgeClasses,
  getPaymentStatusBadgeLabel,
  getPaymentStatusColorClass,
  getPaymentStatusLabel,
  getPaymentWhatsappDisabledReason,
  isCashPayment,
  shouldHidePaymentLink,
} from '@/utils/reservation-payment';
import {
  canSendInvoiceWhatsapp as canSendInvoiceWhatsappForRow,
  getReservationClientMobile,
  getSendInvoiceWhatsappDisabledReason,
} from '@/utils/reservation-invoice-whatsapp';

function formatSessionLabel(
  session: {
    start_time?: string;
    end_time?: string;
    date?: string;
    time_period?: string;
    status_label?: string;
  },
  locale: string = 'en'
) {
  let start = '—';
  let end = '—';
  let day = '—';

  try {
    if (session?.start_time) {
      start = new Date(session.start_time).toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    if (session?.end_time) {
      end = new Date(session.end_time).toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    if (session?.date) {
      day = new Date(session.date).toLocaleDateString(locale, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  } catch {
    // keep defaults
  }

  const timePeriod = session?.time_period ?? '—';
  return { day, timePeriod, start, end, status: session?.status_label };
}

function formatSignedAt(value?: string | null, locale: string = 'en') {
  if (!value) return null;
  try {
    return new Date(value).toLocaleString(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(value);
  }
}

function getStatusColor(status: string | number | undefined) {
  const s = String(status ?? '');
  if (s === '1') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (s === '2') return 'bg-blue-50 text-blue-800 border-blue-200';
  if (s === '3') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (s === '4') return 'bg-red-50 text-red-800 border-red-200';
  if (s === '5') return 'bg-violet-50 text-violet-800 border-violet-200';
  if (s === '6') return 'bg-gray-50 text-gray-800 border-gray-200';
  if (s === '8') return 'bg-rose-50 text-rose-800 border-rose-200';
  return 'bg-gray-50 text-gray-700 border-gray-200';
}

function getSourceColor(source: string | null | undefined) {
  if (source === 'Application') return 'bg-indigo-50 text-indigo-800 border-indigo-200';
  if (source === 'Website') return 'bg-sky-50 text-sky-800 border-sky-200';
  if (source === 'Dashboard') return 'bg-teal-50 text-teal-800 border-teal-200';
  return 'bg-gray-50 text-gray-700 border-gray-200';
}

function CustomerTierBadge({ tier }: { tier?: string | null }) {
  const value = (tier || '').trim();
  if (!value) return <span className="text-gray-500">—</span>;

  let colorClasses =
    'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-800 border-gray-200';
  let symbol = '🙂';
  if (value === 'فضي') {
    colorClasses =
      'bg-gradient-to-r from-slate-50 to-zinc-100 text-slate-800 border-slate-200';
    symbol = '🥈';
  } else if (value === 'ذهبي') {
    colorClasses =
      'bg-gradient-to-r from-amber-50 to-yellow-100 text-amber-900 border-amber-200';
    symbol = '🥇';
  } else if (value === 'VIP') {
    colorClasses =
      'bg-gradient-to-r from-fuchsia-50 to-purple-100 text-purple-900 border-purple-200';
    symbol = '👑';
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
        colorClasses
      )}
    >
      <span aria-hidden>{symbol}</span>
      {value}
    </Badge>
  );
}

function Section({
  title,
  icon: Icon,
  children,
  className,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-xl border border-gray-200 bg-white p-5 shadow-sm',
        className
      )}
    >
      <div className="mb-4 flex items-center gap-2 border-b border-gray-100 pb-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <Title as="h5" className="text-sm font-semibold text-gray-900">
          {title}
        </Title>
      </div>
      {children}
    </section>
  );
}

function IdentityValue({ number, type }: { number?: string | null; type?: string | null }) {
  if (!number) return <>—</>;
  const label = identityTypeLabel(type);

  return (
    <>
      <bdi>{number}</bdi>
      {label ? <> · <UiString value={label} /></> : null}
    </>
  );
}

function DetailItem({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  const display =
    value === null || value === undefined || value === '' ? '—' : value;

  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <div className="mt-1 text-sm font-medium text-gray-900">{display}</div>
    </div>
  );
}

function useReservationDetails(
  reservation: any,
  names?: {
    services?: ReadonlyMap<string, string>;
    categories?: ReadonlyMap<string, string>;
  }
) {
  const patientName = getReservationPatientName(reservation);

  const serviceName = reservationRelationLabel(reservation, 'service', names?.services) || '—';
  const categoryName = reservationRelationLabel(reservation, 'category', names?.categories) || '—';
  const doctorName = resolveLocalizedNameOrFallback(reservation?.doctor?.name);

  const cityName =
    resolveLocalizedNameOrFallback(reservation?.address?.city) !== '—'
      ? resolveLocalizedNameOrFallback(reservation?.address?.city)
      : resolveLocalizedNameOrFallback(reservation?.patient?.city?.name);

  const stateName =
    resolveLocalizedNameOrFallback(reservation?.address?.state) !== '—'
      ? resolveLocalizedNameOrFallback(reservation?.address?.state)
      : resolveLocalizedNameOrFallback(
          reservation?.patient?.state?.name ?? reservation?.patient?.state
        );

  const countryName = resolveLocalizedNameOrFallback(
    reservation?.address?.country ?? reservation?.patient?.country?.name
  );

  const addressParts = [
    reservation?.address?.street,
    reservation?.address?.building,
    reservation?.address?.apartment,
  ].filter(Boolean);

  const addressText =
    addressParts.length > 0
      ? addressParts.join(', ')
      : reservation?.address?.link ?? '—';

  return {
    patientName,
    serviceName,
    categoryName,
    doctorName,
    cityName,
    stateName,
    countryName,
    addressText,
  };
}

export function ReservationViewContent({
  reservation,
  canEdit = false,
  canSendPaymentWhatsapp = false,
  canSendInvoiceWhatsapp = false,
  onReservationUpdate,
}: {
  reservation: any;
  canEdit?: boolean;
  canSendPaymentWhatsapp?: boolean;
  canSendInvoiceWhatsapp?: boolean;
  onReservationUpdate?: (updated: any) => void;
}) {
  const { t, i18n } = useTranslation('reservations');
  const ui = useUiString();
  const locale = i18n.language?.startsWith('ar') ? 'ar' : 'en';
  const currency = t('reservation_view_currency');
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const { data: servicesCatalog } = useServices('limit=1000');
  const { data: categoriesCatalog } = useCategories('limit=1000');
  const relationNames = useMemo(
    () => ({
      services: catalogNameMap(asRecordList(servicesCatalog?.data ?? servicesCatalog)),
      categories: catalogNameMap(asRecordList(categoriesCatalog?.data ?? categoriesCatalog)),
    }),
    [servicesCatalog, categoriesCatalog]
  );
  const {
    patientName,
    serviceName,
    categoryName,
    doctorName,
    cityName,
    stateName,
    countryName,
    addressText,
  } = useReservationDetails(reservation, relationNames);

  const paidLabel = ui(getPaymentStatusLabel(reservation));
  const paymentStatusBadge = (() => {
    const label = getPaymentStatusBadgeLabel(reservation?.payment_status);
    return label ? ui(label) : label;
  })();
  const confirmCashEnabled = canEdit && canConfirmCashPayment(reservation);
  const confirmCashDisabledReason = getConfirmCashPaymentDisabledReason(reservation);
  const clientMobile = getReservationClientMobile(reservation);
  const paymentWhatsappEnabled =
    canSendPaymentWhatsapp && !shouldHidePaymentLink(reservation);
  const paymentWhatsappDisabledReason = getPaymentWhatsappDisabledReason(reservation);
  const invoiceWhatsappEnabled =
    canSendInvoiceWhatsapp && canSendInvoiceWhatsappForRow(reservation);
  const invoiceWhatsappDisabledReason =
    getSendInvoiceWhatsappDisabledReason(reservation);

  const handleWhatsAppPayment = async () => {
    if (!paymentWhatsappEnabled) return;

    try {
      await client.reservations.createPaymentWhatsapp({
        reservation_id: reservation.id,
      });
      toast.success(t('reservation_view_toast_payment_sent'));
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          t('reservation_view_toast_payment_failed')
      );
    }
  };

  const handleSendInvoiceWhatsapp = async () => {
    if (!invoiceWhatsappEnabled) return;

    if (
      clientMobile &&
      !window.confirm(
        t('reservation_view_confirm_send_invoice', { mobile: clientMobile })
      )
    ) {
      return;
    }

    try {
      await client.reservations.sendInvoiceWhatsapp(reservation.id);
      toast.success(t('reservation_view_toast_invoice_sending'));
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          t('reservation_view_toast_invoice_failed')
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Hero summary */}
      <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 via-white to-primary/5 p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
              {t('reservation_view_reservation')}
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              #{reservation?.id ?? '—'}
            </p>
            <p className="mt-1 text-sm text-gray-600">{patientName}</p>
            {reservation?.referral_id ? (
              <p className="mt-1 font-mono text-xs text-gray-500">
                {t('referral_id', 'Referral ID')}: {reservation.referral_id}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              color={reservation?.billing_type === 'b2b' ? 'info' : 'primary'}
              className="uppercase"
            >
              {reservation?.billing_type === 'b2b' ? 'b2b' : 'b2c'}
            </Badge>
            <span
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-semibold',
                getStatusColor(reservation?.status)
              )}
            >
              {reservation?.status_label ?? '—'}
            </span>
            {reservation?.reservation_source && (
              <span
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold',
                  getSourceColor(reservation.reservation_source)
                )}
              >
                {reservation.reservation_source}
              </span>
            )}
            {paymentStatusBadge && (
              <span
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold',
                  getPaymentStatusBadgeClasses(reservation?.payment_status)
                )}
              >
                {paymentStatusBadge}
              </span>
            )}
            {isCashPayment(reservation?.payment_method) && (
              <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-800">
                {t('reservation_view_cash')}
              </span>
            )}
            <CustomerTierBadge tier={reservation?.customer_tier} />
            {Number(reservation?.rework) > 0 && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                {t('reservation_view_rework')}: {reservation.rework}
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-white/80 px-3 py-2.5 ring-1 ring-gray-100">
            <p className="text-xs text-gray-500">{t('reservation_view_total')}</p>
            <p className="text-base font-bold text-gray-900">
              {reservation?.total_amount
                ? `${reservation.total_amount} ${currency}`
                : '—'}
            </p>
          </div>
          <div className="rounded-lg bg-white/80 px-3 py-2.5 ring-1 ring-gray-100">
            <p className="text-xs text-gray-500">
              {t('reservation_view_remaining')}
            </p>
            <p className="text-base font-bold text-gray-900">
              {reservation?.remaining_payment != null
                ? `${reservation.remaining_payment} ${currency}`
                : '—'}
            </p>
          </div>
          <div className="rounded-lg bg-white/80 px-3 py-2.5 ring-1 ring-gray-100">
            <p className="text-xs text-gray-500">
              {t('reservation_view_sessions')}
            </p>
            <p className="text-base font-bold text-gray-900">
              {reservation?.sessions_count ?? '—'}
            </p>
          </div>
          <div className="rounded-lg bg-white/80 px-3 py-2.5 ring-1 ring-gray-100">
            <p className="text-xs text-gray-500">
              {t('reservation_view_payment')}
            </p>
            <p
              className={cn(
                'text-base font-bold',
                getPaymentStatusColorClass(reservation)
              )}
            >
              {paidLabel}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Section title={t('reservation_view_patient_information')} icon={PiUser}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailItem
              label={t('reservation_view_full_name')}
              value={patientName}
              className="sm:col-span-2"
            />
            <DetailItem label={t('reservation_view_mobile')} value={clientMobile} />
            {reservation?.alternative_phones?.length ? (
              <DetailItem
                label={t('alternative_phones_title')}
                value={<LookupDetails parts={reservation.alternative_phones} />}
              />
            ) : null}
            <DetailItem
              label={t('reservation_view_email')}
              value={
                reservation?.patient?.email ?? reservation?.guest_info?.email
              }
            />
            <DetailItem
              label={t('reservation_view_national_id')}
              value={
                <IdentityValue
                  number={reservation?.patient?.national_id}
                  type={reservation?.patient?.national_id_type}
                />
              }
            />
            {reservation?.booking_national_id &&
            reservation.booking_national_id !==
              normalizeIdentityNumber(reservation?.patient?.national_id) ? (
              <DetailItem
                label={t('reservation_view_booking_national_id')}
                value={
                  <IdentityValue
                    number={reservation.booking_national_id}
                    type={reservation.booking_national_id_type}
                  />
                }
              />
            ) : null}
            <DetailItem
              label={t('reservation_view_gender')}
              value={reservation?.patient?.gender}
            />
          </div>
        </Section>

        <Section title={t('reservation_view_appointment')} icon={PiCalendarCheck}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailItem label={t('reservation_view_doctor')} value={doctorName} />
            <DetailItem label={t('reservation_view_service')} value={serviceName} />
            <DetailItem label={t('reservation_view_category')} value={categoryName} />
            <DetailItem
              label={t('reservation_view_seen')}
              value={
                reservation?.seen
                  ? t('reservation_view_yes')
                  : t('reservation_view_no')
              }
            />
            <DetailItem label={t('reservation_view_cc')} value={reservation?.cc} />
            <DetailItem
              label={t('reservation_view_rework')}
              value={
                Number(reservation?.rework) > 0 ? (
                  <Badge variant="flat" color="warning">
                    {reservation.rework}
                  </Badge>
                ) : (
                  reservation?.rework ?? 0
                )
              }
            />
            <DetailItem
              label={t('reservation_view_source_campaign')}
              value={
                reservation?.source_campaign ? (
                  <UiString value={String(reservation.source_campaign)} />
                ) : (
                  reservation?.source_campaign
                )
              }
            />
            <DetailItem
              label={t('reservation_view_pain_location')}
              value={reservation?.pain_location}
            />
            {reservation?.status_reason && (
              <DetailItem
                label={t('reservation_view_status_reason', 'Status reason')}
                value={
                  <UiString
                    value={t(
                      `status_reason_${reservation.status_reason}`,
                      formatStatusReasonLabel(reservation.status_reason)
                    )}
                  />
                }
              />
            )}
          </div>
        </Section>

        <Section title={t('reservation_view_location')} icon={PiMapPin}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailItem label={t('reservation_view_city')} value={cityName} />
            <DetailItem label={t('reservation_view_state')} value={stateName} />
            <DetailItem label={t('reservation_view_country')} value={countryName} />
            <DetailItem
              label={t('reservation_view_address')}
              value={addressText}
              className="sm:col-span-2"
            />
            {reservation?.address?.link && (
              <div className="sm:col-span-2">
                <a
                  href={reservation.address.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex text-sm font-medium text-primary hover:underline"
                >
                  {t('reservation_view_open_in_maps')}
                </a>
              </div>
            )}
          </div>
        </Section>

        <Section title={t('reservation_view_payment')} icon={PiCurrencyDollar}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailItem
              label={t('reservation_view_payment_method')}
              value={
                isCashPayment(reservation?.payment_method)
                  ? t('reservation_view_cash')
                  : reservation?.payment_method
              }
            />
            {reservation?.payment_gateway && (
              <DetailItem
                label={t('reservation_view_actual_payment_method')}
                value={describeActualPaymentMethod(reservation, locale)}
              />
            )}
            <DetailItem
              label={t('reservation_view_payment_status')}
              value={paymentStatusBadge ?? paidLabel}
            />
            {reservation?.payment_discount != null &&
              Number(reservation.payment_discount) > 0 && (
                <DetailItem
                  label={t('reservation_view_payment_discount')}
                  value={`${reservation.payment_discount}%`}
                />
              )}
            {reservation?.provider_fee != null &&
              Number(reservation.provider_fee) > 0 && (
                <DetailItem
                  label={t('reservation_view_provider_fee')}
                  value={`${reservation.provider_fee} ${currency}`}
                />
              )}
            <DetailItem
              label={t('reservation_view_sub_total')}
              value={
                reservation?.sub_total
                  ? `${reservation.sub_total} ${currency}`
                  : undefined
              }
            />
            {Number(reservation?.fees) > 0 && (
              <DetailItem
                label={t('reservation_view_fees_vat')}
                value={`${reservation.fees} ${currency}`}
              />
            )}
            <DetailItem
              label={t('reservation_view_total_amount')}
              value={
                reservation?.total_amount
                  ? `${reservation.total_amount} ${currency}`
                  : undefined
              }
            />
            <DetailItem
              label={t('reservation_view_remaining')}
              value={
                reservation?.remaining_payment != null
                  ? `${reservation.remaining_payment} ${currency}`
                  : undefined
              }
            />
          </div>
        </Section>
      </div>

      {(reservation?.notes || reservation?.dates?.length > 0) && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {reservation?.notes && (
            <Section
              title={t('reservation_view_notes')}
              icon={PiNotePencil}
              className="lg:col-span-1"
            >
              <Text as="p" className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                <UiString value={String(reservation.notes)} />
              </Text>
            </Section>
          )}

          {reservation?.dates?.length > 0 && (
            <Section
              title={t('reservation_view_sessions_count', {
                count: reservation.dates.length,
              })}
              icon={PiClock}
              className={reservation?.notes ? '' : 'lg:col-span-2'}
            >
              <ul className="space-y-3">
                {reservation.dates.map((session: any, index: number) => {
                  const { day, timePeriod, start, end, status } =
                    formatSessionLabel(session, locale);
                  const hasSignature =
                    session?.has_signature === true ||
                    Boolean(session?.signed_at);
                  const signedAtText = formatSignedAt(session?.signed_at, locale);
                  const reportUrl = session?.report_url;
                  const attended = session?.doctor_attended === true;
                  const sessionDoctor = resolveLocalizedNameOrFallback(
                    session?.doctor?.name,
                    ''
                  );
                  return (
                    <li
                      key={session?.id ?? index}
                      className="flex gap-3 rounded-lg border border-gray-100 bg-gray-50/80 p-3"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900">{day}</p>
                        <p className="mt-0.5 text-sm text-gray-600">
                          {timePeriod} · {start} – {end}
                        </p>
                        {sessionDoctor && (
                          <p className="mt-0.5 text-sm font-medium text-gray-800">
                            {sessionDoctor}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {status && (
                            <span className="inline-block rounded-full bg-white px-2 py-0.5 text-xs font-medium text-gray-600 ring-1 ring-gray-200">
                              {status}
                            </span>
                          )}
                          {hasSignature ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                              <PiSealCheck className="h-3.5 w-3.5" />
                              {t('reservation_view_signed')}
                              {signedAtText && (
                                <span className="font-normal text-emerald-700">
                                  · {signedAtText}
                                </span>
                              )}
                            </span>
                          ) : attended ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                              {t('reservation_view_attended_not_signed')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs font-medium text-gray-500">
                              {t('reservation_view_not_signed')}
                            </span>
                          )}
                          {reportUrl && (
                            <a
                              href={reportUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-xs font-semibold text-primary hover:bg-primary/10"
                            >
                              <PiFilePdf className="h-3.5 w-3.5" />
                              {t('reservation_view_view_report')}
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
        </div>
      )}

      {(canEdit || canSendPaymentWhatsapp || canSendInvoiceWhatsapp) && (
        <div className="flex flex-wrap justify-end gap-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          {canSendPaymentWhatsapp && (
            <Tooltip
              size="sm"
              content={() =>
                paymentWhatsappEnabled
                  ? t('reservation_view_send_payment_whatsapp_tip')
                  : paymentWhatsappDisabledReason ??
                    t('reservation_view_send_payment_whatsapp')
              }
              placement="top"
              color="invert"
              className={modalTooltipClassName}
            >
              <span className="inline-flex">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!paymentWhatsappEnabled}
                  className={cn(!paymentWhatsappEnabled && 'cursor-not-allowed')}
                  onClick={handleWhatsAppPayment}
                >
                  <ChatSolidIcon className="me-1.5 h-4 w-4" />
                  {t('reservation_view_send_payment_whatsapp')}
                </Button>
              </span>
            </Tooltip>
          )}

          {canSendInvoiceWhatsapp && (
            <Tooltip
              size="sm"
              content={() =>
                invoiceWhatsappEnabled
                  ? t('reservation_view_send_invoice_whatsapp_tip')
                  : invoiceWhatsappDisabledReason ??
                    t('reservation_view_send_invoice_whatsapp')
              }
              placement="top"
              color="invert"
              className={modalTooltipClassName}
            >
              <span className="inline-flex">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!invoiceWhatsappEnabled}
                  className={cn(
                    invoiceWhatsappEnabled
                      ? 'text-emerald-700 hover:text-emerald-800'
                      : 'cursor-not-allowed'
                  )}
                  onClick={handleSendInvoiceWhatsapp}
                >
                  <PiReceipt className="me-1.5 h-4 w-4" />
                  {t('reservation_view_send_invoice_whatsapp')}
                </Button>
              </span>
            </Tooltip>
          )}

          {canEdit && (
            <Tooltip
              size="sm"
              content={() =>
                confirmCashEnabled
                  ? t('reservation_view_confirm_mark_paid_tip')
                  : confirmCashDisabledReason ??
                    t('reservation_view_confirm_mark_paid')
              }
              placement="top"
              color="invert"
              className={modalTooltipClassName}
            >
              <span className="inline-flex">
                <Button
                  size="sm"
                  disabled={!confirmCashEnabled}
                  className={cn(!confirmCashEnabled && 'cursor-not-allowed')}
                  onClick={() => confirmCashEnabled && setConfirmModalOpen(true)}
                >
                  {t('reservation_view_confirm_mark_paid')}
                </Button>
              </span>
            </Tooltip>
          )}
        </div>
      )}

      <ConfirmCashPaymentModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        reservationId={Number(reservation?.id)}
        onSuccess={(updatedReservation) => {
          onReservationUpdate?.(updatedReservation);
        }}
      />

      <div className="flex flex-wrap gap-4 rounded-lg border border-dashed border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-500">
        <span>
          <span className="font-medium text-gray-600">
            {t('reservation_view_created')}:
          </span>{' '}
          {reservation?.created_at ?? '—'}
        </span>
        <span>
          <span className="font-medium text-gray-600">
            {t('reservation_view_updated')}:
          </span>{' '}
          {reservation?.updated_at ?? '—'}
        </span>
      </div>
    </div>
  );
}

export default function ReservationViewModal({
  reservation,
  canEdit = false,
  canSendPaymentWhatsapp = false,
  canSendInvoiceWhatsapp = false,
}: {
  reservation: any;
  canEdit?: boolean;
  canSendPaymentWhatsapp?: boolean;
  canSendInvoiceWhatsapp?: boolean;
}) {
  const { t } = useTranslation('reservations');
  const { closeModal } = useModal();
  const [localReservation, setLocalReservation] = useState(reservation);

  useEffect(() => {
    setLocalReservation(reservation);
  }, [reservation]);

  return (
    <div className="flex max-h-[90vh] flex-col overflow-hidden bg-gray-50/50">
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
        <div>
          <Title as="h4" className="text-lg font-semibold text-gray-900">
            {t('reservation_view_title')}
          </Title>
          <Text as="p" className="mt-0.5 text-sm text-gray-500">
            {canEdit
              ? t('reservation_view_subtitle_edit')
              : t('reservation_view_subtitle_readonly')}
          </Text>
        </div>
        <Button onClick={closeModal} variant="outline" size="sm" className="shrink-0">
          <PiXBold className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        <ReservationViewContent
          reservation={localReservation}
          canEdit={canEdit}
          canSendPaymentWhatsapp={canSendPaymentWhatsapp}
          canSendInvoiceWhatsapp={canSendInvoiceWhatsapp}
          onReservationUpdate={setLocalReservation}
        />
      </div>
    </div>
  );
}
