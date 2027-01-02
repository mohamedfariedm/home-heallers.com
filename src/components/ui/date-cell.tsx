import cn from '@/utils/class-names';
import { formatDate } from '@/utils/format-date';

interface DateCellProps {
  date: Date;
  className?: string;
  dateFormat?: string;
  dateClassName?: string;
  timeFormat?: string;
  timeClassName?: string;
}

export default function DateCell({
  date,
  className,
  timeClassName,
  dateClassName,
  dateFormat = 'MMMM D, YYYY',
  timeFormat = 'h:mm A',
}: DateCellProps) {
  const formattedDate = formatDate(date, dateFormat);
  const formattedTime = formatDate(date, timeFormat);
  const isValid = formattedDate !== '—' && formattedTime !== '—';

  return (
    <div className={cn(className, 'grid gap-1 text-start')}>
      <time
        dateTime={isValid ? formatDate(date, 'YYYY-MM-DD') : undefined}
        className={cn('font-medium text-gray-700', dateClassName)}
      >
        {formattedDate}
      </time>
      {isValid ? (
        <time
          dateTime={formatDate(date, 'HH:mm:ss')}
          className={cn('text-[13px] text-gray-500', timeClassName)}
        >
          {formattedTime}
        </time>
      ) : null}
    </div>
  );
}
