'use client';

import Link from 'next/link';
import { Tooltip } from '@/components/ui/tooltip';
import { HeaderCell } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { ActionIcon } from '@/components/ui/action-icon';
import PencilIcon from '@/components/icons/pencil';
import DateCell from '@/components/ui/date-cell';
import DeletePopover from '@/app/shared/delete-popover';
import TrashIcon from '@/components/icons/trash';
import CreateButton from '../create-button';
import InvoiceForm from './invoices-form';
import InvoiceView from '@/components/ui/invoiceView';
import EyeIcon from '@/components/icons/eye';
import StatusBadge from '@/app/shared/zatca/status-badge';
import type { ZatcaPermissions } from '@/app/shared/zatca/permissions';
import { PiShieldCheck } from 'react-icons/pi';
import { resolveInvoiceCategories } from '@/utils/invoice-category';
import { UiString } from '@/components/ui/ui-string';
import { describeActualPaymentMethod } from '@/utils/actual-payment-method';

type Columns = {
  data: any[];
  sortConfig?: any;
  handleSelectAll: any;
  checkedItems: string[];
  onDeleteItem: (id: string[]) => void;
  onHeaderCellClick: (value: string) => void;
  onChecked?: (id: string) => void;
  zatcaPermissions?: ZatcaPermissions;
};

export const getColumns = ({
  data,
  sortConfig,
  checkedItems,
  onDeleteItem,
  onHeaderCellClick,
  handleSelectAll,
  onChecked,
  zatcaPermissions,
}: Columns) => [
  {
    title: (
      <div className="ps-2">
        <Checkbox
          title={'Select All'}
          onChange={handleSelectAll}
          checked={checkedItems.length === data.length}
          className="cursor-pointer"
        />
      </div>
    ),
    dataIndex: 'checked',
    key: 'checked',
    width: 20,
    render: (_: any, row: any) => (
      <div className="inline-flex">
        <Checkbox
          className="cursor-pointer"
          checked={checkedItems.includes(row.id)}
          {...(onChecked && { onChange: () => onChecked(row.id) })}
        />
      </div>
    ),
  },
  {
    title: <></>,
    dataIndex: 'action',
    key: 'action',
    width: 20,
    render: (_: string, row: any) => {
      const locked = Boolean(row.is_locked);
      const showZatcaLink = zatcaPermissions?.view;

      return (
        <div className="flex items-center gap-3">
          {!locked && (
            <Tooltip
              size="sm"
              content={() => 'Edit Invoice'}
              placement="top"
              color="invert"
            >
              <CreateButton
                icon={
                  <ActionIcon
                    tag="span"
                    size="sm"
                    variant="outline"
                    className="hover:!border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087] "
                  >
                    <PencilIcon className="h-4 w-4" />
                  </ActionIcon>
                }
                view={<InvoiceForm initValues={row} />}
                label=""
                customSize="960px"
                className="m-0 bg-transparent p-0 text-gray-700"
              />
            </Tooltip>
          )}
          <Tooltip
            size="sm"
            content={() => 'Show Invoice'}
            placement="top"
            color="invert"
          >
            <CreateButton
              icon={
                <ActionIcon
                  tag="span"
                  size="sm"
                  variant="outline"
                  className="hover:!border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087] "
                >
                  <EyeIcon className="h-4 w-4" />
                </ActionIcon>
              }
              view={<InvoiceView invoiceData={row} />}
              customSize="750px"
              label=""
              className="m-0 bg-transparent p-0 text-gray-700"
            />
          </Tooltip>
          {showZatcaLink && (
            <Tooltip
              size="sm"
              content={() => 'ZATCA detail'}
              placement="top"
              color="invert"
            >
              <Link href={`/invoices/${row.id}`}>
                <ActionIcon
                  tag="span"
                  size="sm"
                  variant="outline"
                  className="hover:!border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087] "
                >
                  <PiShieldCheck className="h-4 w-4" />
                </ActionIcon>
              </Link>
            </Tooltip>
          )}
          {!locked && (
            <DeletePopover
              title={`Delete Invoice`}
              description={`Are you sure you want to delete invoice #${row.invoice_number}?`}
              onDelete={() => onDeleteItem([row.id])}
            >
              <ActionIcon
                size="sm"
                variant="outline"
                aria-label={'Delete Invoice'}
                className="cursor-pointer hover:!border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087] "
              >
                <TrashIcon className="h-4 w-4" />
              </ActionIcon>
            </DeletePopover>
          )}
        </div>
      );
    },
  },
  {
    title: <HeaderCell align="center" title="Invoice Number" />,
    dataIndex: 'invoice_number',
    key: 'invoice_number',
    width: 100,
    render: (_: string, row: any) => (
      <div className="w-full text-center">{row.invoice_number}</div>
    ),
  },
  // {
  //   title: <HeaderCell align="center" title="Customer Name" />,
  //   dataIndex: 'customer_name',
  //   key: 'customer_name',
  //   width: 100,
  //   render: (_: string, row: any) => (
  //     <div className="w-full text-center">
  //       <AvatarCard
  //         src={row?.image?.original || ''}
  //         name={row.customer_name}
  //       />
  //     </div>
  //   ),
  // },
  // {
  //   title: <HeaderCell align="center" title="Service Name" />,
  //   dataIndex: 'service_name',
  //   key: 'service_name',
  //   width: 100,
  //   render: (_: string, row: any) => (
  //     <div className="w-full text-center">{row.service_name}</div>
  //   ),
  // },
  // {
  //   title: <HeaderCell align="center" title="Service Code" />,
  //   dataIndex: 'service_code',
  //   key: 'service_code',
  //   width: 80,
  //   render: (_: string, row: any) => (
  //     <div className="w-full text-center">{row.service_code}</div>
  //   ),
  // },
  // {
  //   title: <HeaderCell align="center" title="Session Price" />,
  //   dataIndex: 'session_price',
  //   key: 'session_price',
  //   width: 80,
  //   render: (_: string, row: any) => (
  //     <div className="w-full text-center">{row.session_price} ر.س</div>
  //   ),
  // },
  // {
  //   title: <HeaderCell align="center" title="Session Count" />,
  //   dataIndex: 'session_count',
  //   key: 'session_count',
  //   width: 80,
  //   render: (_: string, row: any) => (
  //     <div className="w-full text-center">{row.session_count}</div>
  //   ),
  // },
  {
    title: <HeaderCell align="center" title="Category" />,
    dataIndex: 'category_name',
    key: 'category_name',
    width: 140,
    render: (_: string, row: any) => (
      <div className="w-full text-center">
        {resolveInvoiceCategories(row) || '—'}
      </div>
    ),
  },
  {
    title: <HeaderCell align="center" title="Discount" />,
    dataIndex: 'discount',
    key: 'discount',
    width: 80,
    render: (_: string, row: any) => (
      <div className="w-full text-center">{row.discount} ر.س</div>
    ),
  },
  {
    title: <HeaderCell align="center" title="Payment discount" />,
    dataIndex: 'payment_discount',
    key: 'payment_discount',
    width: 110,
    render: (_: string, row: any) => (
      <div className="w-full text-center">{row.payment_discount ?? 0} ر.س</div>
    ),
  },
  {
    title: <HeaderCell align="center" title="Total Before Tax" />,
    dataIndex: 'total_before_tax',
    key: 'total_before_tax',
    width: 100,
    render: (_: string, row: any) => (
      <div className="w-full text-center">{row.total_before_tax} ر.س</div>
    ),
  },
  {
    title: <HeaderCell align="center" title="Tax Total" />,
    dataIndex: 'tax_total',
    key: 'tax_total',
    width: 80,
    render: (_: string, row: any) => (
      <div className="w-full text-center">{row.tax_total} ر.س</div>
    ),
  },
  {
    title: <HeaderCell align="center" title="Grand Total" />,
    dataIndex: 'grand_total',
    key: 'grand_total',
    width: 100,
    render: (_: string, row: any) => (
      <div className="w-full text-center">{row.grand_total} ر.س</div>
    ),
  },
  {
    title: <HeaderCell align="center" title="Balance Due" />,
    dataIndex: 'balance_due',
    key: 'balance_due',
    width: 100,
    render: (_: string, row: any) => (
      <div className="w-full text-center">{row.balance_due} ر.س</div>
    ),
  },
  {
    title: <HeaderCell align="center" title="Status" />,
    dataIndex: 'status',
    key: 'status',
    width: 100,
    render: (_: string, row: any) => (
      <div className="w-full text-center">
        {row.status ? <UiString value={String(row.status)} /> : '—'}
      </div>
    ),
  },
  ...(zatcaPermissions?.view
    ? [
        {
          title: <HeaderCell align="center" title="Business" />,
          dataIndex: 'business_status',
          key: 'business_status',
          width: 100,
          render: (_: string, row: any) =>
            row.business_status ? (
              <div className="flex justify-center">
                <StatusBadge kind="business" value={row.business_status} />
              </div>
            ) : (
              <span className="text-gray-400">—</span>
            ),
        },
        {
          title: <HeaderCell align="center" title="ZATCA" />,
          dataIndex: 'zatca_status',
          key: 'zatca_status',
          width: 120,
          render: (_: string, row: any) =>
            row.zatca_status != null && row.zatca_status !== '' ? (
              <div className="flex justify-center">
                <StatusBadge kind="zatca" value={row.zatca_status} />
              </div>
            ) : (
              <span className="text-gray-400">—</span>
            ),
        },
      ]
    : []),
  {
    title: <HeaderCell align="center" title="Payment Method" />,
    dataIndex: 'actual_payment_method',
    key: 'actual_payment_method',
    width: 120,
    render: (_: string, row: any) => (
      <div className="w-full text-center">
        {describeActualPaymentMethod(row) ?? '—'}
        {row.payment_gateway && (
          <div className="text-xs text-gray-500">via {row.payment_gateway}</div>
        )}
      </div>
    ),
  },
  {
    title: <HeaderCell align="center" title="Paid" />,
    dataIndex: 'is_paid',
    key: 'is_paid',
    width: 80,
    render: (_: string, row: any) => (
      <div className="w-full text-center">
        {row.is_paid ? (
          <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
            <UiString value="Paid" />
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
            <UiString value="Unpaid" />
          </span>
        )}
      </div>
    ),
  },
  {
    title: (
      <HeaderCell
        align="center"
        title="Invoice Date"
        sortable
        ascending={
          sortConfig?.direction === 'asc' && sortConfig?.key === 'invoice_date'
        }
      />
    ),
    onHeaderCell: () => onHeaderCellClick('invoice_date'),
    dataIndex: 'invoice_date',
    key: 'invoice_date',
    width: 100,
    render: (value: Date) => <DateCell date={value} />,
  },
];
