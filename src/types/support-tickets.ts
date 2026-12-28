export type SupportTicketStatus = 'open' | 'closed';
export type SupportTicketStage = 'new' | 'in_progress' | 'resolved';
export type SupportMessageType = 'text' | 'location' | 'image' | 'voice';
export type SupportSenderType = 'client' | 'support';
export type SupportSystemEvent =
  | 'welcome'
  | 'close_requested'
  | 'close_request_dismissed'
  | 'resolved'
  | 'closed';

export interface SupportAgent {
  id: number;
  name: string;
  email?: string;
}

export type SupportChannel = 'mobile' | 'website';
export type SupportGuestSessionStatus = 'active' | 'ended' | 'expired' | 'linked';

/**
 * `id` is `null` for website visitors (no account). Use `guest_id` for them.
 * The whole object can still be `null` on a ticket (deleted account).
 */
export interface SupportTicketClient {
  id: number | null;
  guest_id?: number | null;
  is_guest?: boolean;
  name: string;
  mobile?: string | null;
  whatsapp_number?: string | null;
  email?: string | null;
  locale?: string | null;
}

export interface SupportTicketGuest {
  id: number;
  name: string | null;
  phone: string | null;
  session_status: SupportGuestSessionStatus;
  started_at: string | null;
  last_seen_at: string | null;
  page_url: string | null;
  referrer: string | null;
  utm: Record<string, string> | null;
}

/** Returned by GET {id} only, for visitor tickets. The phone is NOT verified. */
export interface SupportTicketRelated {
  phone_verified: boolean;
  matched_clients: { id: number; name: string; mobile: string | null }[];
  guest_tickets: {
    id: number;
    number: number;
    guest_id: number;
    status: SupportTicketStatus;
    created_at: string;
  }[];
}

export interface SupportTicketParticipant extends SupportAgent {
  messages_count: number;
}

export interface SupportActivityPerson {
  id: number | null;
  name: string | null;
}

/** One action on a ticket (who, what, when). `event` may be newer than this client. */
export interface SupportTicketActivity {
  id: number;
  event: string;
  actor: { type: 'staff' | 'client' | 'system'; id: number | null; name: string | null };
  properties: {
    /** People for assignment events, stage values for `stage_changed`. */
    from?: SupportActivityPerson | string;
    to?: SupportActivityPerson | string;
    auto?: boolean;
    note?: string;
    reason?: string;
    message_id?: number;
    message_type?: string;
  };
  created_at: string | null;
}

export interface SupportTicketActivitiesPage {
  activities: SupportTicketActivity[];
  next_cursor: string | null;
}

export interface SupportTicketLastMessage {
  id: number;
  type: SupportMessageType;
  preview: string | null;
  sender_type: SupportSenderType;
  is_deleted: boolean;
  at: string;
}

/** A record the customer had selected when they opened the chat. `name` is null if it was deleted. */
export interface SupportContextEntity {
  id: number;
  name: string | null;
}

export interface SupportContextReservation {
  id: number;
  exists: boolean;
  status: string | null;
  payment_status: string | null;
  payment_method: string | null;
  total_amount: string | number | null;
  created_at: string | null;
}

export interface SupportContextDevice {
  platform?: 'android' | 'ios';
  app_version?: string;
  app_build?: number;
  os_version?: string;
  device_model?: string;
}

/**
 * Where the customer was when they opened the chat. `screen`, `extra` and `page_url`
 * come from the customer's device: render as plain text only.
 */
export interface SupportTicketContext {
  id: number;
  is_origin: boolean;
  channel: SupportChannel | null;
  screen: string | null;
  screen_label: string | null;
  action: string | null;
  action_label: string | null;
  entry_point: string | null;
  entry_point_label: string | null;
  category: SupportContextEntity | null;
  service: SupportContextEntity | null;
  package: SupportContextEntity | null;
  doctor: SupportContextEntity | null;
  city: SupportContextEntity | null;
  reservation: SupportContextReservation | null;
  extra: Record<string, string | number | boolean> | null;
  page_url: string | null;
  device: SupportContextDevice | null;
  at: string | null;
}

export interface SupportTicket {
  id: number;
  number: number;
  title: string;
  status: SupportTicketStatus;
  status_label: string;
  stage: SupportTicketStage;
  stage_label: string;
  channel?: SupportChannel;
  channel_label?: string;
  last_client_channel?: SupportChannel | null;
  last_client_channel_label?: string | null;
  is_guest?: boolean;
  client: SupportTicketClient | null;
  guest?: SupportTicketGuest | null;
  related?: SupportTicketRelated | null;
  assignee: SupportAgent | null;
  assigned_at: string | null;
  /** Whether the current user may hand this ticket over. REST only: never in realtime payloads. */
  can_assign?: boolean;
  participants?: SupportTicketParticipant[];
  close_requested: boolean;
  close_requested_at: string | null;
  closed_at: string | null;
  closed_by: SupportAgent | null;
  close_note: string | null;
  unread_count: number;
  client_messages_count: number;
  client_last_read_message_id: number | null;
  first_response_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  last_message: SupportTicketLastMessage | null;
  /** Where the ticket was opened from (origin visit). Null for tickets created before this field. */
  context?: SupportTicketContext | null;
  /** The customer's most recent visit; same `id` as `context` until they come back. */
  latest_context?: SupportTicketContext | null;
  /** GET {id} only: every visit, oldest first (max 50). Not sent over realtime. */
  context_history?: SupportTicketContext[];
}

export interface SupportMessage {
  id: number;
  ticket_id: number;
  sender_type: SupportSenderType;
  sender: (SupportAgent & { is_guest?: boolean }) | null;
  /** Channel a customer message was sent from; null for support/system messages. */
  channel?: SupportChannel | null;
  is_system: boolean;
  system_event: SupportSystemEvent | null;
  type: SupportMessageType;
  body: string | null;
  body_translations?: { ar?: string; en?: string } | null;
  metadata: {
    width?: number;
    height?: number;
    duration_seconds?: number;
    [key: string]: unknown;
  } | null;
  client_message_id: string | null;
  delivered_at: string | null;
  read_at: string | null;
  is_deleted: boolean;
  deleted_at: string | null;
  media_url: string | null;
  created_at: string;
}

export interface SupportTicketsMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface SupportTicketsListResponse {
  tickets: SupportTicket[];
  meta: SupportTicketsMeta;
}

export interface SupportMessagesPage {
  messages: SupportMessage[];
  next_cursor: string | null;
  prev_cursor: string | null;
}

export interface SupportTicketsStats {
  open: number;
  new: number;
  in_progress: number;
  resolved: number;
  close_requested: number;
  unassigned: number;
  mine: number;
  unread_tickets: number;
  website_open?: number;
  mobile_open?: number;
  guest_open?: number;
}

export interface SupportTicketsUnreadCount {
  unread_tickets: number;
  unread_messages: number;
}

export interface SupportTicketsAgentOption {
  id: number;
  name: string;
  email: string;
  open_assigned_count: number;
}

export interface SupportTicketsSettings {
  welcome_message: { ar: string; en: string };
}

export interface SendSupportTextInput {
  type: 'text' | 'location';
  body: string;
  client_message_id?: string;
}

export interface SendSupportMediaInput {
  type: 'image' | 'voice';
  file: File | Blob;
  fileName?: string;
  client_message_id?: string;
  metadata?: { width?: number; height?: number; duration_seconds?: number };
}

export interface SupportMessagesReadEvent {
  ticket_id: number;
  reader_role: 'client' | 'support';
  last_read_message_id: number;
  reader: { id: number; name: string } | null;
}
