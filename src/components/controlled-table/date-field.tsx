'use client';

'use client';

import { DatePicker, DatePickerProps } from '@/components/ui/datepicker';
import { useTranslation } from 'react-i18next';
import { translateUiString } from '@/utils/translate-ui-string';

export default function DateFiled({
  onClear,
  placeholderText = 'Select date',
  inputProps,
  ...props
}: DatePickerProps<any> & { onClear?: () => void }) {
  const { t } = useTranslation('forms');
  return (
    <div>
      <DatePicker
        monthsShown={1}
        placeholderText={translateUiString(placeholderText, t)}
        selectsRange={false}
        inputProps={{
          inputClassName:
            'h-9 rounded-xl border-gray-200 ring-[#143087]/20 focus:border-[#143087] focus:ring-[#143087]/20 [&_input]:text-ellipsis',
          ...inputProps,
        }}
        className="w-72"
        {...props}
      />
    </div>
  );
}

