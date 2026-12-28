import type { SupportTicket } from '@/types/support-tickets';

export interface SupportTicketsPermissions {
  view: boolean;
  assign: boolean;
  close: boolean;
  settings: boolean;
}

/** The assign permission, or being the ticket's current owner (decided by the backend). */
export function canAssignTicket(ticket: Pick<SupportTicket, 'can_assign'>, access: SupportTicketsPermissions) {
  return ticket.can_assign ?? access.assign;
}

export function resolveSupportTicketsPermissions(
  userPermissions: string[] = []
): SupportTicketsPermissions {
  const has = (key: string) => userPermissions.includes(key);

  return {
    view: has('support_tickets'),
    assign: has('support_tickets_assign'),
    close: has('support_tickets_close'),
    settings: has('support_tickets_settings'),
  };
}
