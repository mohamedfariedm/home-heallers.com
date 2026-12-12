/** Options aligned with `suport-form.tsx` selects — used for kanban column filters. */

import { SOURCE_CAMPAIGN_OPTIONS } from '@/app/shared/source-campaign-options';
import { LEAD_REASON_CALL_OPTIONS } from '@/config/dashboard-enums';
import { isLeadsQualificationFilterKey } from './kanban-filter-columns';

export const kanbanStatusOptions = [

  { label: 'Draft', value: 'draft' },
  { label: 'New', value: 'new' },
  { label: 'Negotiation', value: 'negotiation' },
  { label: 'Success', value: 'success' },
  { label: 'Possible', value: 'possible' },
  { label: 'Failed', value: 'failed' },
];

export const kanbanGenderOptions = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
];

export const kanbanCommunicationChannelOptions = [
  { label: 'Call', value: 'Call' },
  { label: 'WhatsApp', value: 'WhatsApp' },
  { label: 'Lead Form', value: 'Lead Form' },
];

/** Outbound (marketing) create — Call + WhatsApp only. */
export const kanbanOutboundCommunicationChannelOptions = [
  { label: 'Call', value: 'Call' },
  { label: 'WhatsApp', value: 'WhatsApp' },
];

/**
 * Set by the blog lead form and offer popup.
 * Display only on marketing kanban edit, view, and cards — not selectable, and not on create.
 */
export const kanbanMarketingSystemCommunicationChannelOptions = [
  { label: 'Blog Lead Form', value: 'blog_lead_form' },
  { label: 'Offer Popup', value: 'offer_popup' },
];

export const kanbanOperationCommunicationChannelOptions = [
  { label: 'Call', value: 'Call' },
];

export const kanbanSeoCommunicationChannelOptions = [
  { label: 'Lead Form', value: 'Lead Form' },
];

export const kanbanSpecialtyOptions = [
  { label: 'Physiotherapy', value: 'Physiotherapy' },
  { label: 'Nursing visits', value: 'Nursing visits' },
  { label: 'Doctors visits', value: 'Doctors visits' },
  { label: 'Caregivers', value: 'Caregivers' },
  { label: 'Extendcare', value: 'Extendcare' },
];

export const kanbanYesNoOptions = [
  { label: 'Yes', value: 'yes' },
  { label: 'No', value: 'no' },
];

/** No separate list in the lead form; same channel set as Source for consistent filtering. */
export const kanbanLeadSourceOptions = SOURCE_CAMPAIGN_OPTIONS;

const communicationChannelLabelByValue = new Map(
  [
    ...kanbanCommunicationChannelOptions,
    ...kanbanOutboundCommunicationChannelOptions,
    ...kanbanMarketingSystemCommunicationChannelOptions,
    ...kanbanOperationCommunicationChannelOptions,
    ...kanbanSeoCommunicationChannelOptions,
  ].map((option) => [option.value, option.label])
);

export function isMarketingSystemCommunicationChannel(
  value?: string | null
): boolean {
  const raw = String(value ?? '').trim();
  return kanbanMarketingSystemCommunicationChannelOptions.some(
    (option) => option.value === raw
  );
}

export function formatCommunicationChannelLabel(value?: string | null): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  return communicationChannelLabelByValue.get(raw) ?? raw;
}

const specialtyKeys = new Set(['specialtie_1', 'specialtie_2', 'specialtie_3']);

export function getKanbanColumnSelectPlaceholder(columnKey: string): string {
  if (columnKey === 'status') return 'Select status';
  if (columnKey === 'offer') return 'Select offer';
  if (columnKey === 'gender') return 'Select gender';
  if (columnKey === 'lead_source') return 'Select lead source';
  if (columnKey === 'source_campaign') return 'Select source';
  if (columnKey === 'communication_channel') return 'Select channel';
  if (columnKey === 'reason_call') return 'Select reason call';
  if (columnKey === 'nationality_name') return 'Select nationality';
  if (columnKey === 'country_name') return 'Select country';
  if (columnKey === 'city_name') return 'Select city';
  if (specialtyKeys.has(columnKey)) return 'Select specialty';
  if (isLeadsQualificationFilterKey(columnKey)) return 'Select answer';
  return 'Select';
}

export function getKanbanStaticSelectOptions(
  columnKey: string
): { label: string; value: string }[] | null {
  switch (columnKey) {
    case 'status':
      return kanbanStatusOptions;
    case 'gender':
      return kanbanGenderOptions;
    case 'lead_source':
      return kanbanLeadSourceOptions;
    case 'source_campaign':
      return SOURCE_CAMPAIGN_OPTIONS;
    case 'communication_channel':
      return kanbanCommunicationChannelOptions;
    case 'reason_call':
      return LEAD_REASON_CALL_OPTIONS;
    case 'specialtie_1':
    case 'specialtie_2':
    case 'specialtie_3':
      return kanbanSpecialtyOptions;
    default:
      if (isLeadsQualificationFilterKey(columnKey)) {
        return kanbanYesNoOptions;
      }
      return null;
  }
}
