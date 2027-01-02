'use client';

import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { PiPlusBold, PiTrash } from 'react-icons/pi';
import { ActionIcon } from '@/components/ui/action-icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Props = {
  /** null: the API hid the numbers from this user. */
  value: string[] | null | undefined;
  onChange: (phones: string[]) => void;
  /** react-hook-form error of the array field. */
  error?: any;
  disabled?: boolean;
};

/** Any number of extra contact numbers. The primary number is a separate field. */
export default function AlternativePhonesField({
  value,
  onChange,
  error,
  disabled = false,
}: Props) {
  const { t } = useTranslation('reservations');
  const listRef = useRef<HTMLDivElement>(null);
  const phones = value ?? [];

  const add = () => {
    onChange([...phones, '']);
    setTimeout(() => {
      const inputs = listRef.current?.querySelectorAll('input');
      inputs?.[inputs.length - 1]?.focus();
    });
  };

  return (
    <div className="col-span-full space-y-3">
      <div>
        <p className="text-sm font-medium text-gray-900">
          {t('alternative_phones_title')}
        </p>
        <p className="text-xs text-gray-500">
          {value === null || value === undefined
            ? t('alternative_phones_hidden')
            : t('alternative_phones_hint')}
        </p>
      </div>

      {value ? (
        <>
          <div ref={listRef} className="grid gap-3 sm:grid-cols-2">
            {phones.map((phone, index) => (
              <div key={index} className="flex items-start gap-2">
                <Input
                  type="tel"
                  className="flex-1"
                  aria-label={t('alternative_phones_number', {
                    number: index + 1,
                  })}
                  placeholder="05XXXXXXXX"
                  value={phone}
                  disabled={disabled}
                  onChange={(event) =>
                    onChange(
                      phones.map((item, i) =>
                        i === index ? event.target.value : item
                      )
                    )
                  }
                  error={
                    error?.[index]?.message
                      ? t('alternative_phones_invalid')
                      : undefined
                  }
                />
                <ActionIcon
                  type="button"
                  variant="outline"
                  disabled={disabled}
                  aria-label={t('alternative_phones_remove', {
                    number: index + 1,
                  })}
                  onClick={() => onChange(phones.filter((_, i) => i !== index))}
                  className="shrink-0 text-gray-500 hover:text-red-600"
                >
                  <PiTrash className="h-4 w-4" />
                </ActionIcon>
              </div>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={add}
          >
            <PiPlusBold className="me-1.5 h-3.5 w-3.5" />
            {t('alternative_phones_add')}
          </Button>
        </>
      ) : null}
    </div>
  );
}
