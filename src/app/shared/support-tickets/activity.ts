import type { TFunction } from 'i18next';
import type { SupportTicketActivity, SupportTicketStage } from '@/types/support-tickets';
import { stageLabel } from './utils';

const STAGES = ['new', 'in_progress', 'resolved'];

function stageName(t: TFunction, value: unknown): string {
  return STAGES.includes(String(value)) ? stageLabel(t, value as SupportTicketStage) : String(value ?? '—');
}

export function activityActor(t: TFunction, activity: SupportTicketActivity): string {
  if (activity.actor.type === 'client') return t('st_act_actor_client');
  if (activity.actor.type === 'system') return t('st_act_actor_system');
  return activity.actor.name || '—';
}

/** One line saying who did what. Unknown events (newer backend) show their raw name. */
export function activityText(t: TFunction, activity: SupportTicketActivity): string {
  const { event, properties } = activity;
  const actor = activityActor(t, activity);
  const from = properties.from;
  const to = properties.to;
  const personName = (value: unknown) =>
    (value && typeof value === 'object' && (value as { name?: string | null }).name) || '—';

  switch (event) {
    case 'claimed':
      return t(properties.auto ? 'st_act_claimed_auto' : 'st_act_claimed', { actor });
    case 'taken_over':
      return t('st_act_taken_over', { actor, from: personName(from) });
    case 'assigned':
      return from
        ? t('st_act_reassigned', { actor, from: personName(from), to: personName(to) })
        : t('st_act_assigned', { actor, to: personName(to) });
    case 'unassigned':
      return t('st_act_unassigned', { actor, from: personName(from) });
    case 'stage_changed':
      return t(properties.auto ? 'st_act_stage_changed_auto' : 'st_act_stage_changed', {
        actor,
        from: stageName(t, from),
        to: stageName(t, to),
      });
    case 'close_requested':
      return t('st_act_close_requested', { actor });
    case 'close_request_dismissed':
      return t('st_act_close_request_dismissed', { actor });
    case 'closed':
      return t(
        properties.reason === 'client_account_deleted' ? 'st_act_closed_account_deleted' : 'st_act_closed',
        { actor }
      );
    case 'message_deleted':
      return t('st_act_message_deleted', { actor });
    default:
      return `${actor}: ${event}`;
  }
}
