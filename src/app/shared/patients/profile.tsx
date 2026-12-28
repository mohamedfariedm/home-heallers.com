'use client';

import { UiString } from '@/components/ui/ui-string';
import { identityTypeLabel } from '@/utils/identity';
import Image from 'next/image';
import Link from 'next/link';
import { Text } from '@/components/ui/text';
import { Badge } from '@/components/ui/badge';
import { ActionIcon } from '@/components/ui/action-icon';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/datepicker';
import Spinner from '@/components/ui/spinner';
import EyeIcon from '@/components/icons/eye';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { usePermissions } from '@/context/PermissionsContext';
import WalletTab from '@/app/shared/wallet/wallet-tab';
import PatientDoctorsSection from '@/app/shared/patients/doctors-section';
import PatientDoctorFilter from '@/app/shared/patients/doctor-filter';
import type { PatientHistoryFilters, PatientHistorySummary } from '@/framework/patients';
import { resolveLocalizedNameOrFallback } from '@/utils/resolve-localized-name';
import {
  PiCalendarBold,
  PiPhoneBold,
  PiEnvelopeBold,
  PiIdentificationBadgeBold,
  PiDropBold,
  PiGlobeHemisphereEastBold,
  PiMapPinBold,
  PiMapTrifoldBold,
  PiCurrencyCircleDollarBold,
  PiCheckCircleBold,
  PiClockBold,
} from 'react-icons/pi';

type Attachment = {
  id?: number | string;
  url: string;
  name?: string;
  mime?: string;
};

type Reservation = {
  id: number;
  status: number | string;
  status_label: string;
  type: string;
  paid: number;
  sessions_count: number;
  total_amount: string;
  notes?: string | null;
  pain_location?: string | null;
  created_at: string;
  sessions?: Array<{
    id: number;
    date: string;
    time: string;
    start_time: string;
    end_time: string;
    time_period: string;
    status: number | string;
    status_label: string;
    doctor_id?: number | null;
    doctor?: { id: number; name?: { ar?: string; en?: string } | null } | null;
  }>;
  attachments?: Attachment[];
  review?: any;
};

type PatientProfileViewProps = {
  patient: any;
  historyFilters?: PatientHistoryFilters;
  onHistoryFiltersChange?: (filters: PatientHistoryFilters) => void;
  isHistoryLoading?: boolean;
  defaultTab?: 'overview' | 'reservations' | 'attachments' | 'wallet';
};

export default function PatientProfileView({
  patient,
  historyFilters = {},
  onHistoryFiltersChange,
  isHistoryLoading = false,
  defaultTab = 'overview',
}: PatientProfileViewProps) {
  // `name` can arrive as a plain string, an {ar, en} object, or a JSON string of that object.
  const name = resolveLocalizedNameOrFallback(patient?.name);
  const isFemale = patient?.gender === 'female';
  const { permissions } = usePermissions();
  const canViewWallet = permissions.includes('wallet.view');
  const [activeTab, setActiveTab] = useState<'overview' | 'reservations' | 'attachments' | 'wallet'>(defaultTab);

  // Backend totals for the active filters. Older backends don't send it.
  const summary: PatientHistorySummary | undefined = patient?.history_summary;
  const hasActiveFilters = Boolean(
    historyFilters.history_doctor_id ||
      historyFilters.history_date_from ||
      historyFilters.history_date_to
  );

  const kpis = useMemo(() => {
    const reservations = Array.isArray(patient?.reservations) ? patient.reservations : [];
    const sessions = reservations.flatMap((r: any) => r.sessions || []);
    const completed = sessions.filter(
      (s: any) => String(s.status ?? '').toLowerCase() === 'completed'
    ).length;
    // The summary only replaces the local count while a filter is on, so unfiltered numbers stay as before.
    const useSummary = hasActiveFilters && summary;
    return {
      reservationsCount: useSummary ? summary.reservations_count : reservations.length,
      sessionsCount: useSummary ? summary.sessions_count : sessions.length,
      completedSessions: useSummary ? summary.completed_sessions_count : completed,
    };
  }, [patient, summary, hasActiveFilters]);

  const rangeStart = historyFilters.history_date_from
    ? dayjs(historyFilters.history_date_from).toDate()
    : null;
  const rangeEnd = historyFilters.history_date_to
    ? dayjs(historyFilters.history_date_to).toDate()
    : null;

  function handleDateRangeChange(dates: [Date | null, Date | null]) {
    const [start, end] = dates;
    onHistoryFiltersChange?.({
      ...historyFilters,
      history_date_from: start ? dayjs(start).format('YYYY-MM-DD') : undefined,
      history_date_to: end ? dayjs(end).format('YYYY-MM-DD') : undefined,
    });
  }

  function handleDoctorChange(doctorId: number | undefined) {
    onHistoryFiltersChange?.({ ...historyFilters, history_doctor_id: doctorId });
  }

  function clearFilters() {
    onHistoryFiltersChange?.({});
  }

  // Name of the selected doctor, from the sessions the backend returned for this filter.
  const selectedDoctor =
    historyFilters.history_doctor_id != null
      ? ((patient?.reservations ?? [])
          .flatMap((r: Reservation) => r.sessions ?? [])
          .find((s: { doctor_id?: number | null }) => s.doctor_id === historyFilters.history_doctor_id)
          ?.doctor ?? null)
      : null;
  const selectedDoctorName = selectedDoctor?.name
    ? resolveLocalizedNameOrFallback(selectedDoctor.name)
    : null;

  function isImage(mimeOrUrl?: string) {
    if (!mimeOrUrl) return false;
    const lower = mimeOrUrl.toLowerCase();
    return (
      lower.includes('image/') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.png') ||
      lower.endsWith('.webp') ||
      lower.endsWith('.gif')
    );
  }

  function isPdf(mimeOrUrl?: string) {
    if (!mimeOrUrl) return false;
    const lower = mimeOrUrl.toLowerCase();
    return lower.includes('application/pdf') || lower.endsWith('.pdf');
  }

  const headerBg =
    'bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`rounded-2xl p-6 text-white shadow-sm ${headerBg}`}>
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-2xl font-semibold ring-1 ring-white/25">
            {String(name).slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Text className="text-2xl font-semibold leading-none">{name}</Text>
              {patient?.gender ? (
                <Badge
                  color={isFemale ? 'pink' : 'blue'}
                  rounded="md"
                  className="bg-white/20 text-white"
                >
                  {patient.gender}
                </Badge>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-white/90">
              <div className="inline-flex items-center gap-1.5">
                <PiPhoneBold className="h-4 w-4" />
                <span>{patient?.mobile ?? '—'}</span>
              </div>
              <span className="opacity-60">•</span>
              <div className="inline-flex items-center gap-1.5">
                <PiEnvelopeBold className="h-4 w-4" />
                <span>{patient?.email ?? '—'}</span>
              </div>
              <span className="opacity-60">•</span>
              <div className="inline-flex items-center gap-1.5">
                <PiCalendarBold className="h-4 w-4" />
                <span>DOB {patient?.date_of_birth ? new Date(patient.date_of_birth).toLocaleDateString() : '—'}</span>
              </div>
            </div>
          </div>
          {/* KPIs */}
          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <KpiCard label="Reservations" value={kpis.reservationsCount} />
            <KpiCard label="Sessions" value={kpis.sessionsCount} />
            <KpiCard label="Completed" value={kpis.completedSessions} />
          </div>
        </div>
        {/* Tabs */}
        <div className="mt-6 flex gap-1 rounded-lg bg-white/10 p-1 text-sm">
          <TabBtn active={activeTab === 'overview'} onClick={() => setActiveTab('overview')}>Overview</TabBtn>
          <TabBtn active={activeTab === 'reservations'} onClick={() => setActiveTab('reservations')}>Reservations</TabBtn>
          <TabBtn active={activeTab === 'attachments'} onClick={() => setActiveTab('attachments')}>Attachments</TabBtn>
          {canViewWallet && (
            <TabBtn active={activeTab === 'wallet'} onClick={() => setActiveTab('wallet')}>Wallet</TabBtn>
          )}
        </div>
      </div>

      {/* Content */}
      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <Text className="mb-4 text-base font-semibold">Basic information</Text>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InfoIconRow icon={<PiIdentificationBadgeBold className="h-4 w-4" />} label="National ID" value={patient?.national_id ? (<><bdi>{patient.national_id}</bdi>{identityTypeLabel(patient.national_id_type) ? <> · <UiString value={identityTypeLabel(patient.national_id_type)} /></> : null}</>) : '—'} />
                <InfoIconRow icon={<PiCalendarBold className="h-4 w-4" />} label="Date of birth" value={patient?.date_of_birth ? new Date(patient.date_of_birth).toLocaleDateString() : '—'} />
                <InfoIconRow icon={<PiDropBold className="h-4 w-4" />} label="Blood group" value={patient?.blood_group ?? '—'} />
                <InfoIconRow icon={<PiGlobeHemisphereEastBold className="h-4 w-4" />} label="Languages" value={patient?.languages_spoken ?? '—'} />
                <InfoIconRow icon={<PiIdentificationBadgeBold className="h-4 w-4" />} label="Insurance ID" value={patient?.insurance_id ?? '—'} />
                <InfoIconRow icon={<PiIdentificationBadgeBold className="h-4 w-4" />} label="Insurance company" value={patient?.insurance_company ?? '—'} />
              </div>
            </section>

            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <Text className="mb-4 text-base font-semibold">Location</Text>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <InfoIconRow icon={<PiGlobeHemisphereEastBold className="h-4 w-4" />} label="Nationality" value={resolveLocalizedNameOrFallback(patient?.nationality?.name)} />
                <InfoIconRow icon={<PiMapTrifoldBold className="h-4 w-4" />} label="Country" value={resolveLocalizedNameOrFallback(patient?.country?.name)} />
                <InfoIconRow icon={<PiMapPinBold className="h-4 w-4" />} label="City" value={resolveLocalizedNameOrFallback(patient?.city?.name)} />
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <Text className="mb-4 text-base font-semibold">Meta</Text>
              <div className="grid grid-cols-1 gap-3">
                <InfoIconRow icon={<PiCalendarBold className="h-4 w-4" />} label="Created at" value={patient?.created_at ?? '—'} />
                <InfoIconRow icon={<PiCalendarBold className="h-4 w-4" />} label="Updated at" value={patient?.updated_at ?? '—'} />
                <InfoIconRow icon={<PiIdentificationBadgeBold className="h-4 w-4" />} label="Nickname" value={patient?.nickname ?? '—'} />
                <InfoIconRow icon={<PiIdentificationBadgeBold className="h-4 w-4" />} label="Code" value={patient?.code ?? '—'} />
              </div>
            </section>
          </aside>
        </div>
      )}

      {activeTab === 'reservations' && patient?.id != null && (
        <PatientDoctorsSection
          patientId={patient.id}
          dateFrom={historyFilters.history_date_from}
          dateTo={historyFilters.history_date_to}
        />
      )}

      {activeTab === 'reservations' && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Text className="text-base font-semibold">Reservations</Text>
              <Badge rounded="md" className="bg-gray-100">{patient?.reservations?.length ?? 0}</Badge>
              {isHistoryLoading ? <Spinner size="sm" className="ms-2" /> : null}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              {patient?.id != null ? (
                <PatientDoctorFilter
                  patientId={patient.id}
                  value={historyFilters.history_doctor_id}
                  dateFrom={historyFilters.history_date_from}
                  dateTo={historyFilters.history_date_to}
                  onChange={handleDoctorChange}
                />
              ) : null}
              <div className="min-w-[240px]">
                <DatePicker
                  selectsRange
                  startDate={rangeStart}
                  endDate={rangeEnd}
                  onChange={(dates) =>
                    handleDateRangeChange(dates as [Date | null, Date | null])
                  }
                  placeholderText="Filter by session date range"
                  dateFormat="dd MMM yyyy"
                  inputProps={{ size: 'sm', label: 'Session dates' }}
                />
              </div>
              {hasActiveFilters && (
                <Button size="sm" variant="outline" onClick={clearFilters}>
                  Clear
                </Button>
              )}
            </div>
          </div>

          {historyFilters.history_doctor_id != null && summary ? (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <span className="font-semibold">
                {selectedDoctorName ?? `Doctor #${historyFilters.history_doctor_id}`}
              </span>{' '}
              completed{' '}
              <span className="font-semibold">{summary.completed_sessions_count}</span>{' '}
              {summary.completed_sessions_count === 1 ? 'session' : 'sessions'} for{' '}
              <span className="font-semibold">{name}</span>
              {' '}({summary.sessions_count} total
              {historyFilters.history_date_from || historyFilters.history_date_to
                ? ' in the selected dates'
                : ''}
              ).
            </div>
          ) : summary ? (
            <div className="mb-4 text-sm text-gray-600">
              <span className="font-semibold">{summary.completed_doctors_count}</span>{' '}
              {summary.completed_doctors_count === 1 ? 'doctor' : 'doctors'} completed
              sessions ·{' '}
              <span className="font-semibold">{summary.completed_sessions_count}</span>{' '}
              completed of {summary.sessions_count} sessions
            </div>
          ) : null}

          {hasActiveFilters && (patient?.reservations ?? []).length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-200 p-8 text-center text-sm text-gray-600">
              {historyFilters.history_doctor_id != null
                ? 'No sessions found for this patient and doctor.'
                : 'No sessions found for the selected dates.'}
            </div>
          ) : null}

          <div className="space-y-4">
            {(patient?.reservations ?? []).map((r: Reservation) => (
              <div key={r.id} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Text className="font-medium">Reservation #{r.id}</Text>
                  <StatusBadge status={r.status} label={r.status_label} />
                  <div className="inline-flex items-center gap-1 text-xs text-gray-500">
                    <PiCalendarBold className="h-3.5 w-3.5" />
                    Created {r.created_at}
                  </div>
                  <div className="ml-auto inline-flex items-center gap-1 text-sm font-semibold">
                    <PiCurrencyCircleDollarBold className="h-4 w-4" />
                    {r.total_amount} SAR
                  </div>
                </div>

                {r.notes ? (
                  <div className="mt-2 text-sm text-gray-700">
                    {r.notes}
                  </div>
                ) : null}

                {/* Sessions timeline/table hybrid */}
                {Array.isArray(r.sessions) && r.sessions.length > 0 ? (
                  <div className="mt-3">
                    <div className="grid grid-cols-1 gap-2">
                      {r.sessions.map((s) => (
                        <div key={s.id} className="flex items-center gap-3 rounded-md border border-gray-200 px-3 py-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
                            {String(s.status ?? '').toLowerCase() === 'completed' ? (
                              <PiCheckCircleBold className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <PiClockBold className="h-4 w-4 text-amber-600" />
                            )}
                          </div>
                          <div className="grid flex-1 grid-cols-6 items-center gap-2 text-sm">
                            <div className="font-medium">#{s.id}</div>
                            <div>{new Date(s.date).toLocaleDateString()}</div>
                            <div className="text-gray-700">{new Date(s.time).toLocaleString()}</div>
                            <div className="uppercase text-gray-600">{s.time_period}</div>
                            <div className="truncate text-gray-700" title="Doctor">
                              {s.doctor?.name
                                ? resolveLocalizedNameOrFallback(s.doctor.name)
                                : '—'}
                            </div>
                            <div className="flex items-center">
                              <Badge rounded="sm">{s.status_label}</Badge>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'attachments' && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <Text className="mb-4 text-base font-semibold">All attachments</Text>
          <AttachmentsGrid reservations={patient?.reservations ?? []} isImage={isImage} isPdf={isPdf} />
        </section>
      )}

      {activeTab === 'wallet' && canViewWallet && patient?.id != null && (
        <WalletTab
          owner="clients"
          ownerId={patient.id}
          ownerName={name}
        />
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between rounded-md border border-gray-100 bg-gray-50 px-3 py-2">
      <div className="text-xs font-medium text-gray-600">{label}</div>
      <div className="ml-3 text-sm text-gray-900">{value}</div>
    </div>
  );
}

function InfoIconRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border border-gray-100 bg-gray-50 px-3 py-2">
      <div className="inline-flex items-center gap-2">
        {icon}
        <div className="text-xs font-medium text-gray-600">{label}</div>
      </div>
      <div className="ml-3 text-sm text-gray-900">{value}</div>
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-white/15 px-3 py-2 text-white ring-1 ring-white/20">
      <div className="text-[11px] uppercase tracking-wide opacity-80">{label}</div>
      <div className="text-lg font-semibold leading-tight">{value}</div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-3 py-1.5 ${
        active ? 'bg-white text-gray-900 shadow-sm' : 'text-white/85 hover:text-white'
      } transition`}
    >
      {children}
    </button>
  );
}

function StatusBadge({
  status,
  label,
}: {
  status: number | string;
  label: string;
}) {
  const key = String(status ?? '').toLowerCase();
  const color =
    key === '3' || key === 'confirmed'
      ? 'success'
      : key === '1' || key === 'reviewing'
      ? 'warning'
      : key === 'pending'
      ? 'orange'
      : 'gray';
  return <Badge color={color as any} rounded="md">{label}</Badge>;
}

function AttachmentsGrid({
  reservations,
  isImage,
  isPdf,
}: {
  reservations: Reservation[];
  isImage: (u?: string) => boolean;
  isPdf: (u?: string) => boolean;
}) {
  const all = reservations.flatMap((r) =>
    (r.attachments || []).map((a) => ({ reservationId: r.id, ...a }))
  ) as Array<{ reservationId: number; id?: string | number; url: string; name?: string; mime?: string }>;

  if (all.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-200 p-8 text-center text-sm text-gray-600">
        No attachments found.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
      {all.map((att, idx) => {
        const key = att.id ?? `${att.reservationId}-${idx}`;
        const url = att.url;
        const img = isImage(att.mime ?? url);
        const pdf = isPdf(att.mime ?? url);
        return (
          <div key={key} className="group relative overflow-hidden rounded-lg border">
            {img ? (
              <Image
                src={url}
                alt={att.name ?? 'attachment'}
                width={400}
                height={260}
                className="h-36 w-full object-cover"
              />
            ) : (
              <div className="flex h-36 w-full items-center justify-center bg-gray-50 text-sm text-gray-600">
                {pdf ? 'PDF Document' : (att.name ?? 'File')}
              </div>
            )}
            <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-black/40 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100">
              <div className="text-xs text-white">
                <div className="opacity-90">Reservation #{att.reservationId}</div>
                {att.name ? <div className="font-medium">{att.name}</div> : null}
              </div>
              <Link href={url} target="_blank" rel="noopener noreferrer" className="inline-flex">
                <ActionIcon size="sm" variant="solid" className="bg-white text-gray-800 hover:bg-white/90">
                  <EyeIcon className="h-4 w-4" />
                </ActionIcon>
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}

