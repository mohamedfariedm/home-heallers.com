'use client';

import { Empty } from 'rizzui';
import RcTable from 'rc-table';
import { ActionIcon } from '@/components/ui/action-icon';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckboxGroup } from '@/components/ui/checkbox-group';
import { Popover } from '@/components/ui/popover';
import { addSpacesToCamelCase } from '@/utils/add-spaces-to-camel-case';
import { Title, Text } from '@/components/ui/text';
import { useTranslation } from 'react-i18next';
import { PiTextColumns } from 'react-icons/pi';

import cn from '@/utils/class-names';

export type ExtractProps<T> = T extends React.ComponentType<infer P> ? P : T;

const classes = {
  table:
    '[&_.rc-table-content]:overflow-x-auto [&_table]:w-full [&_.rc-table-row:hover]:bg-gray-50/60 [&_.rc-table-row-expand-icon-cell]:w-14',
  thead:
    '[&_thead]:text-left [&_thead]:rtl:text-right [&_th.rc-table-cell]:uppercase [&_th.rc-table-cell]:text-xs [&_th.rc-table-cell]:font-semibold [&_th.rc-table-cell]:tracking-wide [&_th.rc-table-cell]:text-gray-500',
  tCell:
    '[&_.rc-table-cell]:px-4 [&_th.rc-table-cell]:py-3 [&_td.rc-table-cell]:py-3',
  variants: {
    classic:
      'overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm [&_thead]:bg-gray-50 [&_thead]:border-b [&_thead]:border-gray-100 [&_td.rc-table-cell]:border-b [&_td.rc-table-cell]:border-gray-100 [&_.rc-table-row:last-child_td.rc-table-cell]:border-b-0',
    modern:
      '[&_thead_th]:bg-gray-50 [&_td.rc-table-cell]:border-b [&_td.rc-table-cell]:border-gray-200/60 [&_thead_.rc-table-row-expand-icon-cell]:bg-gray-50',
    minimal:
      '[&_thead_th]:bg-gray-50 [&_thead_th:first-child]:rounded-ss-lg [&_thead_th:first-child]:rounded-es-lg [&_thead_th:last-child]:rounded-se-lg [&_thead_th:last-child]:rounded-ee-lg [&_thead_.rc-table-row-expand-icon-cell]:bg-gray-50',
    elegant:
      '[&_thead]:border-y [&_thead]:border-gray-200/60 [&_td.rc-table-cell]:border-b [&_td.rc-table-cell]:border-gray-200/60',
    retro:
      '[&_thead]:border-y [&_thead]:border-gray-200/60 [&_tbody_tr:last-child_td.rc-table-cell]:border-b [&_tbody_tr:last-child_td.rc-table-cell]:border-gray-200/60',
  },
  striped:
    '[&_.rc-table-row:nth-child(2n)_.rc-table-cell]:bg-gray-50/60 [&_.rc-table-row:hover]:bg-transparent',
};

type RCTableProps = ExtractProps<typeof RcTable>;

export interface TableProps
  extends Omit<RCTableProps, 'className' | 'emptyText'> {
  /** Set empty text, it will only appear when table has no data */
  emptyText?: React.ReactElement;
  /** The variants of the component are: */
  variant?: keyof typeof classes.variants;
  /** Add striping style */
  striped?: boolean;
  /** Add custom classes for extra style */
  className?: string;
}

/**
 *  React table component with useful functions. Under the hood we are using `rc-table` package,
 * you can check their official documentation for more details -> https://www.npmjs.com/package/rc-table
 */
export default function Table({
  striped,
  variant = 'classic',
  emptyText,
  className,
  ...props
}: TableProps) {
  const { t } = useTranslation('forms');
  return (
    <RcTable
      className={cn(
        classes.table,
        classes.thead,
        classes.tCell,
        classes.variants[variant],
        striped && classes.striped,
        className
      )}
      emptyText={
        emptyText || (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50">
              <Empty />
            </div>
            <Text className="text-sm font-medium text-gray-700">
              {t('no_data', 'No Data')}
            </Text>
            <Text className="mt-1 text-xs text-gray-400">
              {t('nothing_to_show_here_yet', 'Nothing to show here yet')}
            </Text>
          </div>
        )
      }
      {...props}
    />
  );
}

// Table Header Cell Component
type TextAlign = 'left' | 'center' | 'right';

export interface HeaderCellProps {
  title: React.ReactNode;
  width?: number;
  /** Set table header cell text alignment */
  align?: TextAlign;
  /** Make header cell text ellipsis, you need to set width prop too */
  ellipsis?: boolean;
  /** Make sortable column, it's also required ascending prop too. Check our example for more details. */
  sortable?: boolean;
  /** Make ascending column, it's also required sortable prop too. Check our example for more details. */
  ascending?: boolean;
  /** Add custom classes to the sort icon for extra style */
  iconClassName?: string;
  /** Add custom classes for extra style */
  className?: string;
}

// A util func
function handleTextAlignment(align: TextAlign) {
  if (align === 'center') return 'justify-center';
  if (align === 'right') return 'justify-end';
  return '';
}

function tableTitleKey(title: string) {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function HeaderCell({
  title,
  align = 'left',
  width,
  ellipsis,
  sortable,
  ascending,
  iconClassName,
  className,
}: HeaderCellProps) {
  const { t } = useTranslation('tables');
  const resolvedTitle =
    typeof title === 'string' && /^[\x20-\x7E]+$/.test(title)
      ? t(tableTitleKey(title), { defaultValue: title })
      : title;
  if (ellipsis && width === undefined) {
    console.warn(
      'When ellipsis is true make sure you are using the same column width in HeaderCell component too.'
    );
  }
  if (width !== undefined && ellipsis !== true) {
    console.warn(
      "width prop without ellipsis won't work, please set ellipsis prop true."
    );
  }
  return (
    <div
      className={cn(
        'flex items-center gap-1',
        sortable && 'cursor-pointer',
        handleTextAlignment(align),
        className
      )}
    >
      <div
        {...(ellipsis && { className: 'truncate' })}
        {...(ellipsis && width && { style: { width } })}
      >
        {resolvedTitle}
      </div>
      {sortable && (
        <div className="inline-flex">
          {ascending ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              className={cn('h-auto w-3', iconClassName)}
              viewBox="0 0 16 16"
            >
              <path d="m7.247 4.86-4.796 5.481c-.566.647-.106 1.659.753 1.659h9.592a1 1 0 0 0 .753-1.659l-4.796-5.48a1 1 0 0 0-1.506 0z" />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              className={cn('h-auto w-3', iconClassName)}
              viewBox="0 0 16 16"
            >
              <path d="M7.247 11.14 2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z" />
            </svg>
          )}
        </div>
      )}
    </div>
  );
}

type ToggleColumnsTypes<T> = {
  columns: T[];
  checkedColumns: string[];
  setCheckedColumns: React.Dispatch<React.SetStateAction<string[]>>;
  hideIndex?: number;
};

export function ToggleColumns<T>({
  columns,
  checkedColumns,
  setCheckedColumns,
  hideIndex,
}: ToggleColumnsTypes<T>) {
  const { t } = useTranslation();
  return (
    <div className="">
      <Popover
        content={() => (
          <div className="px-0.5 pt-2 text-left rtl:text-right">
            <Title as="h6" className="mb-1 px-0.5 text-sm font-semibold">
              {t('shared_toggle_columns', 'Toggle Columns')}
            </Title>
            <CheckboxGroup
              values={checkedColumns}
              setValues={setCheckedColumns}
              className="grid grid-cols-2 gap-x-6 gap-y-5 px-1.5 pb-3.5 pt-4"
            >
              {columns.map((column: any, index) => (
                <Checkbox
                  key={column.dataIndex}
                  value={column.dataIndex}
                  label={addSpacesToCamelCase(column.key || column.dataIndex)}
                  labelClassName="ml-2 rtl:mr-2 text-[13px] font-medium"
                  containerClassName="cursor-pointer capitalize"
                  className={cn(
                    hideIndex && index === hideIndex ? 'hidden' : ''
                  )}
                />
              ))}
            </CheckboxGroup>
          </div>
        )}
        shadow="sm"
        placement="bottom-end"
        className="rounded-2xl border border-gray-200 bg-white dark:bg-gray-100 [&>svg]:dark:fill-gray-100"
      >
        <ActionIcon
          variant="outline"
          title={t('shared_toggle_columns', 'Toggle Columns')}
          className="rounded-xl border-gray-200 hover:border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
        >
          <PiTextColumns strokeWidth={3} className=" h-6 w-6" />
        </ActionIcon>
      </Popover>
    </div>
  );
}
