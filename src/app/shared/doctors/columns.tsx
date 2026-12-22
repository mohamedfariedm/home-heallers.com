'use client';

import { HeaderCell } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { ActionIcon } from '@/components/ui/action-icon';
import { Tooltip } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import TrashIcon from '@/components/icons/trash';
import PencilIcon from '@/components/icons/pencil';
import EyeIcon from '@/components/icons/eye';
import Link from 'next/link';
import CreateButton from '../create-button';
import DeletePopover from '@/app/shared/delete-popover';
import CreateOrUpdateDoctors from './doctors-form';
import { Badge } from '@/components/ui/badge';
import ColumnFilterPopover from '@/app/shared/customer-suport/column-filter-popover';
import LookupColumnFilterPopover from '@/app/shared/lookup-column-filter-popover';
import { resolveLocalizedNameOrFallback } from '@/utils/resolve-localized-name';
import { routes } from '@/config/routes';
import { PiToggleLeft, PiToggleRight } from 'react-icons/pi';
import { UiString } from '@/components/ui/ui-string';
import { useUiString } from '@/hooks/use-ui-string';
import { isActiveDoctor } from '@/framework/doctors';

function LanguagesCell({ value }: { value: string }) {
  const ui = useUiString();
  return (
    <>
      {value
        .split(',')
        .map((part) => ui(part.trim()))
        .filter(Boolean)
        .join(', ')}
    </>
  );
}

interface Columns {
  data: any[];
  sortConfig?: any;
  handleSelectAll: any;
  checkedItems: string[];
  onDeleteItem: (id: string[]) => void;
  onHeaderCellClick: (value: string) => void;
  onChecked?: (id: string) => void;
  onFilterChange?: (key: string, value: any) => void;
  onToggleStatus?: (row: any) => void;
  togglingDoctorId?: number | null;
}

export const getColumns = ({
  data,
  sortConfig,
  checkedItems,
  onDeleteItem,
  onHeaderCellClick,
  handleSelectAll,
  onChecked,
  onFilterChange,
  onToggleStatus,
  togglingDoctorId,
}: Columns) => [
  {
    title: (
      <div className="ps-2">
        <Checkbox
          title="Select All"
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
      <Checkbox
        className="cursor-pointer"
        checked={checkedItems.includes(row.id)}
        {...(onChecked && { onChange: () => onChecked(row.id) })}
      />
    ),
  },
  {
    title: <></>,
    dataIndex: 'actions',
    key: 'actions',
    width: 20,
    render: (_: any, row: any) => (
      <div className="flex items-center gap-3">
        <Tooltip size="sm" content={() => 'View profile'} placement="top" color="invert">
          <Link
            href={routes.doctors.detail(row.id)}
            className="p-0 m-0 bg-transparent text-gray-700"
          >
            <ActionIcon tag="span" size="sm" variant="outline">
              <EyeIcon className="h-4 w-4" />
            </ActionIcon>
          </Link>
        </Tooltip>
        <Tooltip size="sm" content={() => 'Edit'} placement="top" color="invert">
          <CreateButton
            customSize="960px"
            icon={
              <ActionIcon
                tag="span"
                size="sm"
                variant="outline"
                className="hover:!border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
              >
                <PencilIcon className="h-4 w-4" />
              </ActionIcon>
            }
            view={<CreateOrUpdateDoctors initValues={row} />}
            label=""
            className="p-0 m-0 bg-transparent text-gray-700"
          />
        </Tooltip>

        <DeletePopover
          title={`Delete Doctor`}
          description={`Are you sure you want to delete doctor #${row.id}?`}
          onDelete={() => onDeleteItem([row.id])}
        >
          <ActionIcon
            size="sm"
            variant="outline"
            className="hover:!border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
          >
            <TrashIcon className="h-4 w-4" />
          </ActionIcon>
        </DeletePopover>
      </div>
    ),
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="ID" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="id" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'id',
    key: 'id',
    width: 70,
    render: (id: number) => (
      <span className="font-semibold text-gray-800">#{id}</span>
    ),
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Name" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="name" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'name',
    key: 'name',
    render: (_: any, row: any) => (
      <div>
        <div className="font-medium">{row?.name?.en ?? '—'}</div>
        <div className="text-sm text-gray-500">{row?.name?.ar ?? '—'}</div>
      </div>
    ),
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Email" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="email" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'email',
    key: 'email',
    render: (email: string) => email ?? '—',
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Doctor Role" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="doctor_role" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'doctor_role',
    key: 'doctor_role',
    render: (doctor_role: string) => (
      <Badge variant="outline" className="capitalize">
        {doctor_role ? <UiString value={doctor_role} /> : '—'}
      </Badge>
    ),
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Department" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="department" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'department',
    key: 'department',
    render: (department: string) =>
      department ? <UiString value={department} /> : '—',
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Specialization" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="specialized_in" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'specialized_in',
    key: 'specialized_in',
    render: (specialized_in: string) =>
      specialized_in ? <UiString value={specialized_in} /> : '—',
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="City" />
        {onFilterChange && (
          <LookupColumnFilterPopover
            columnKey="city_name"
            onFilterChange={onFilterChange}
          />
        )}
      </div>
    ),
    dataIndex: 'city',
    key: 'city',
    render: (_: any, row: any) =>
      row?.city ? resolveLocalizedNameOrFallback(row.city.name) : '—',
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Nationality" />
        {onFilterChange && (
          <LookupColumnFilterPopover
            columnKey="nationality_name"
            onFilterChange={onFilterChange}
          />
        )}
      </div>
    ),
    dataIndex: 'nationality',
    key: 'nationality',
    render: (_: any, row: any) =>
      row?.nationality ? resolveLocalizedNameOrFallback(row.nationality.name) : '—',
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Employment Type" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="employment_type" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'employment_type',
    key: 'employment_type',
    render: (employment_type: string | null, row: any) => {
      if (employment_type === 'full_time') {
        return <Badge variant="outline"><UiString value="Full time" /></Badge>;
      }
      if (employment_type === 'part_time') {
        return (
          <div className="flex flex-col gap-1">
            <Badge variant="outline"><UiString value="Part time" /></Badge>
            {row?.part_time_session_price != null && (
              <span className="text-xs text-gray-500">
                {row.part_time_session_price} <UiString value="SAR / session" />
              </span>
            )}
          </div>
        );
      }
      return (
        <Badge color="warning" variant="outline">
          <UiString value="Not set" />
        </Badge>
      );
    },
  },
  {
    title: <HeaderCell title="Experience" />,
    dataIndex: 'experience',
    key: 'experience',
    render: (experience: number) =>
      experience == null ? '—' : (
        <>
          {experience} <UiString value="years" />
        </>
      ),
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Mobile" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="mobile" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'mobile_number',
    key: 'mobile_number',
    render: (mobile_number: string, row: any) => 
      `${row.country_code || ''} ${mobile_number}`.trim() || '—',
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="National ID" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="national_id" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'national_id',
    key: 'national_id',
    render: (national_id: string) => national_id ?? '—',
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Gender" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="gender" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'gender',
    key: 'gender',
    render: (gender: string) => (
      <Badge >
        {gender ? <UiString value={gender} /> : '—'}
      </Badge>
    ),
  },
  {
    title: <HeaderCell title="Blood Group" />,
    dataIndex: 'blood_group',
    key: 'blood_group',
    render: (blood_group: string) => blood_group ?? '—',
  },
  {
    title: <HeaderCell title="Degree" />,
    dataIndex: 'degree',
    key: 'degree',
    render: (degree: string) => degree ?? '—',
  },
  {
    title: <HeaderCell title="Classification" />,
    dataIndex: 'classification',
    key: 'classification',
    render: (classification: string) =>
      classification ? <UiString value={classification} /> : '—',
  },
  {
    title: <HeaderCell title="Medical School" />,
    dataIndex: 'medical_school',
    key: 'medical_school',
    render: (medical_school: string) => medical_school ?? '—',
  },
  {
    title: <HeaderCell title="Clinic" />,
    dataIndex: 'clinic_name',
    key: 'clinic_name',
    render: (clinic_name: string) => clinic_name ?? '—',
  },
  {
    title: <HeaderCell title="Working Hours" />,
    dataIndex: 'working_hours',
    key: 'working_hours',
    render: (_: any, row: any) => 
      row.from && row.to ? `${row.from} - ${row.to}` : '—',
  },
  {
    title: <HeaderCell title="Registration No." />,
    dataIndex: 'medical_registration_number',
    key: 'medical_registration_number',
    render: (medical_registration_number: string) => medical_registration_number ?? '—',
  },
  {
    title: <HeaderCell title="License Expiry" />,
    dataIndex: 'medical_license_expiry',
    key: 'medical_license_expiry',
    render: (medical_license_expiry: string) => 
      medical_license_expiry ? new Date(medical_license_expiry).toLocaleDateString() : '—',
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Status" />
        {onFilterChange && (
          <ColumnFilterPopover
            columnKey="status"
            onFilterChange={onFilterChange}
            equalsOnly
            offerOptions={[
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
            ]}
          />
        )}
      </div>
    ),
    dataIndex: 'status',
    key: 'status',
    width: 140,
    render: (_status: boolean, row: any) => {
      const isActive = isActiveDoctor(row);
      const isToggling = togglingDoctorId === row.id;

      return (
        <div className="flex items-center gap-2">
          <Badge color={isActive ? 'success' : 'danger'}>
            {isActive ? <UiString value="Active" /> : <UiString value="Inactive" />}
          </Badge>
          {onToggleStatus && (
            <Tooltip
              size="sm"
              content={() => (isActive ? <UiString value="Deactivate doctor" /> : <UiString value="Activate doctor" />)}
              placement="top"
              color="invert"
            >
              <Button
                variant="text"
                size="sm"
                isLoading={isToggling}
                disabled={isToggling}
                onClick={() => onToggleStatus(row)}
                className="hover:!text-gray-900"
              >
                {isActive ? (
                  <PiToggleRight className="h-6 w-6 text-green-600" />
                ) : (
                  <PiToggleLeft className="h-6 w-6 text-gray-400" />
                )}
              </Button>
            </Tooltip>
          )}
        </div>
      );
    },
  },
  {
    title: <HeaderCell title="Languages" />,
    dataIndex: 'languages_spoken',
    key: 'languages_spoken',
    render: (languages_spoken: string) =>
      languages_spoken ? (
        <LanguagesCell value={languages_spoken} />
      ) : (
        '—'
      ),
  },
  {
    title: (
      <div className="flex items-center gap-1">
        <HeaderCell title="Created At" />
        {onFilterChange && (
          <ColumnFilterPopover columnKey="created_at" onFilterChange={onFilterChange} />
        )}
      </div>
    ),
    dataIndex: 'created_at',
    key: 'created_at',
    render: (created_at: string) => {
      if (!created_at) return '—';
      const date = new Date(created_at);
      if (Number.isNaN(date.getTime())) return created_at;
      const locale =
        typeof document !== 'undefined' &&
        document.documentElement.lang?.startsWith('ar')
          ? 'ar'
          : 'en';
      return date.toLocaleString(locale);
    },
  },
];