'use client';

import { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { PiArrowLineUpBold, PiXBold } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { Button } from '@/components/ui/button';
import { Title } from '@/components/ui/text';
import request from '@/framework/utils/request';
import cn from '@/utils/class-names';

type FieldErrors = { date_from?: string[]; date_to?: string[] };

/** The backend filters by the day of cancellation in Asia/Riyadh. */
function todayInRiyadh(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function AutoCancelledExportModal() {
  const { t } = useTranslation('reservations');
  const { closeModal } = useModal();
  const [dateFrom, setDateFrom] = useState(todayInRiyadh);
  const [dateTo, setDateTo] = useState(todayInRiyadh);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setErrors({});
    setLoading(true);
    try {
      // Only the dates: the list filters do not apply to this export.
      const { data } = await request.get<{ download_url?: string }>(
        '/reservations-auto-cancelled-export',
        {
          params: {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
          },
        }
      );

      if (!data?.download_url) {
        toast.error(t('auto_cancelled_export_failed', 'Export failed'));
        return;
      }

      window.location.assign(data.download_url);
      closeModal();
    } catch (error) {
      const response = axios.isAxiosError(error) ? error.response : undefined;

      if (
        response?.status === 404 &&
        response.data?.error === 'NO_DATA_TO_EXPORT'
      ) {
        toast(
          t(
            'auto_cancelled_export_empty',
            'No automatically cancelled sessions in this period'
          ),
          { icon: 'ℹ️' }
        );
      } else if (response?.status === 422 && response.data?.errors) {
        setErrors(response.data.errors);
      } else if (response?.status === 403) {
        toast.error(
          t(
            'auto_cancelled_export_forbidden',
            'You do not have permission to export.'
          )
        );
      } else {
        toast.error(
          response?.data?.message ||
            t('auto_cancelled_export_failed', 'Export failed')
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    {
      name: 'date_from' as const,
      label: t('auto_cancelled_export_from', 'Cancelled from'),
      value: dateFrom,
      onChange: setDateFrom,
      min: undefined,
      max: dateTo || undefined,
    },
    {
      name: 'date_to' as const,
      label: t('auto_cancelled_export_to', 'Cancelled to'),
      value: dateTo,
      onChange: setDateTo,
      min: dateFrom || undefined,
      max: undefined,
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <Title as="h4" className="text-lg font-semibold">
          {t('auto_cancelled_export', 'Export auto-cancelled')}
        </Title>
        <button
          type="button"
          onClick={closeModal}
          aria-label={t('close', 'Close')}
          className="text-gray-500 hover:text-gray-900"
        >
          <PiXBold className="h-5 w-5" />
        </button>
      </div>
      <p className="mb-5 text-sm text-gray-600">
        {t(
          'auto_cancelled_export_hint',
          'Dates are the day of cancellation. Leave both empty to export everything.'
        )}
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <label key={field.name} className="block text-sm text-gray-700">
            {field.label}
            <input
              type="date"
              value={field.value}
              min={field.min}
              max={field.max}
              onChange={(e) => field.onChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 p-2"
            />
            {errors[field.name]?.[0] && (
              <span className="mt-1 block text-sm text-red-500">
                {errors[field.name]?.[0]}
              </span>
            )}
          </label>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button
          variant="outline"
          disabled={loading || (!dateFrom && !dateTo)}
          onClick={() => {
            setDateFrom('');
            setDateTo('');
            setErrors({});
          }}
        >
          {t('auto_cancelled_export_clear', 'Clear dates')}
        </Button>
        <Button
          onClick={handleExport}
          isLoading={loading}
          disabled={loading || Boolean(dateFrom && dateTo && dateFrom > dateTo)}
        >
          {t('auto_cancelled_export_submit', 'Export')}
        </Button>
      </div>
    </div>
  );
}

export default function AutoCancelledExportButton({
  className,
}: {
  className?: string;
}) {
  const { t } = useTranslation('reservations');
  const { openModal } = useModal();

  return (
    <Button
      variant="outline"
      className={cn('w-full @lg:w-auto', className)}
      onClick={() =>
        openModal({ view: <AutoCancelledExportModal />, customSize: '480px' })
      }
    >
      <PiArrowLineUpBold className="me-1.5 h-[17px] w-[17px]" />
      {t('auto_cancelled_export', 'Export auto-cancelled')}
    </Button>
  );
}
