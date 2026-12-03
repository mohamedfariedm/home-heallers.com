import { redirect } from 'next/navigation';

/**
 * Deep link used by support-ticket push notifications (`/support_ticket/{id}`).
 * Forwards to the existing ticket thread page.
 */
export default function SupportTicketDeepLinkPage({
  params,
}: {
  params: { locale: string; id: string };
}) {
  const id = /^\d+$/.test(params.id) ? params.id : '';
  const locale = /^[a-z]{2}$/.test(params.locale) ? params.locale : '';
  const base = locale ? `/${locale}/support-tickets` : '/support-tickets';
  redirect(id ? `${base}/${id}` : base);
}
