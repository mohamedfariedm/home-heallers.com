'use client';

import { useState } from 'react';
import { PiXBold } from 'react-icons/pi';
import { Title, Text } from '@/components/ui/text';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import DateCell from '@/components/ui/date-cell';
import { useIncrementLeadCommunication } from '@/framework/customer-suport';
import { LEAD_REASON_CALL_OPTIONS } from '@/config/dashboard-enums';
import { formatCommunicationChannelLabel } from '@/app/shared/customer-suport/kanban-column-select-options';
import { UiString } from '@/components/ui/ui-string';
import LookupDetails from '@/app/shared/customer-lookup/lookup-details';

interface KanbanCardViewModalProps {
  item: any;
  canEdit?: boolean;
}

export default function KanbanCardViewModal({
  item,
  canEdit = false,
}: KanbanCardViewModalProps) {
  const { closeModal } = useModal();
  const [communicationTimes, setCommunicationTimes] = useState(
    Number(item?.communication_times ?? 0)
  );
  const rework = Number(item?.rework ?? 0);
  const { mutate: incrementCommunication, isPending } =
    useIncrementLeadCommunication();

  const handleIncrementCommunication = () => {
    if (!item?.id) return;
    const nextCount = communicationTimes + 1;
    incrementCommunication(
      { lead_id: item.id, communication_times: nextCount },
      {
        onSuccess: () => setCommunicationTimes(nextCount),
      }
    );
  };

  return (
    <div className="flex flex-grow flex-col gap-6 p-6 @container [&_.rizzui-input-label]:font-medium [&_.rizzui-input-label]:text-gray-900">
      <div className="flex items-center justify-between">
        <Title as="h4" className="font-semibold"><UiString value="Lead Details" /></Title>
        <Button onClick={closeModal}>
          <PiXBold className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-gray-50/80 p-4">
        <div className="flex items-center gap-2">
          <Text className="text-sm text-gray-600"><UiString value="Communication Times" /></Text>
          <Badge variant="flat" color="info">
            {communicationTimes}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Text className="text-sm text-gray-600"><UiString value="Rework" /></Text>
          <Badge
            variant="flat"
            color={rework > 0 ? 'warning' : 'secondary'}
          >
            {rework}
          </Badge>
        </div>
        {canEdit && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={handleIncrementCommunication}
            className="ms-auto"
          >
            {isPending ? <UiString value="Saving..." /> : <UiString value="+1 Contact" />}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-4">
        {/* User Information */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Full Name" /></Title>
          <Text as="p" className="leading-relaxed">
            {item?.name || '-'}
          </Text>
          <Text as="p" className="p-0 m-0">
            ID-{item?.id}
          </Text>
        </div>

        {/* Personal Information */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="First Name" /></Title>
          <Text as="p" className="leading-relaxed">
            {item?.first_name || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Middle Name" /></Title>
          <Text as="p" className="leading-relaxed">
            {item?.middle_name || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Last Name" /></Title>
          <Text as="p" className="leading-relaxed">
            {item?.last_name || '-'}
          </Text>
        </div>

        {/* Lead Information */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Offer" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.offer || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Agent Name" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.agent_name || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Lead Status" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.status || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Status Reason" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.status_reason
              ? String(item.status_reason).replace(/_/g, ' ')
              : '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Last Follow-up" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.last_follow_up_at || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Chief Comment" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.reason || '-'}
          </Text>
        </div>

        {/* Contact and Phone Details */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Primary mobile" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.mobile_phone || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Booking Phone Number" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.booking_phone_number || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Home Phone" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.home_phone || '-'}
          </Text>
        </div>

        {item?.alternative_phones?.length ? (
          <div>
            <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Alternative numbers" /></Title>
            <Text as="p" className="pb-2 leading-relaxed">
              <LookupDetails parts={item.alternative_phones} />
            </Text>
          </div>
        ) : null}

        {/* Address Details */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Address" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.address_1 || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="City" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.city || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="State / Region" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.state || '-'}
          </Text>
        </div>

        {/* Source Details */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Source" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.source_campaign || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Lead Source" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.lead_source || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Communication Channel" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {formatCommunicationChannelLabel(item?.communication_channel) || '-'}
          </Text>
        </div>

        {item?.type === 'operation' && (
          <div>
            <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Reason Call" /></Title>
            <Text as="p" className="pb-2 leading-relaxed">
              {LEAD_REASON_CALL_OPTIONS.find((o) => o.value === item?.reason_call)?.label || '-'}
            </Text>
          </div>
        )}

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="CC" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.cc || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Call Count" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.call_count ?? 0}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Activity Code" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.activity_code || '-'}
          </Text>
        </div>

        {/* Call Results */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Call Sub Result" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.call_sub_result || '-'}
          </Text>
        </div>

        {item?.first_call_time && (
          <div>
            <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="First Call Time" /></Title>
            <Text as="p" className="pb-2 text-start  leading-relaxed">
              <DateCell date={new Date(item?.first_call_time)} />
            </Text>
          </div>
        )}

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Last Call Result" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.last_call_result || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Call Duration (sec)" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.last_call_total_duration || '-'}
          </Text>
        </div>

        {/* Booking Details */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Booking Count" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.booking_count || 0}
          </Text>
        </div>

        {item?.reservation_date_1 && (
          <div>
            <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Reservation Date" /></Title>
            <Text as="p" className="pb-2 leading-relaxed">
              <DateCell date={new Date(item?.reservation_date_1)} />
            </Text>
          </div>
        )}

        {/* Doctors and Specialties */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Doctor" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.doctor1 || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Specialties" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {[item?.specialtie_1, item?.specialtie_2, item?.specialtie_3].filter(Boolean).join(', ') || '-'}
          </Text>
        </div>

        {/* Notes and Ads */}
        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Notes" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.notes || '-'}
          </Text>
        </div>

        <div>
          <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Ads" /></Title>
          <Text as="p" className="pb-2 leading-relaxed">
            {item?.ads || '-'}
          </Text>
        </div>

        {/* Dates */}
        {item?.created_at && (
          <div>
            <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Created At" /></Title>
            <Text as="p" className="pb-2 leading-relaxed">
              {item?.created_at}
            </Text>
          </div>
        )}

        {item?.updated_at && (
          <div>
            <Title as="h6" className="mt-6 font-inter text-sm font-semibold"><UiString value="Modified On" /></Title>
            <Text as="p" className="pb-2 leading-relaxed">
              {item?.updated_at}
            </Text>
          </div>
        )}
      </div>
    </div>
  );
}
