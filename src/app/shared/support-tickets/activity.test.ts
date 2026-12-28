import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import type { SupportTicketActivity } from '@/types/support-tickets';
import { activityText } from './activity';

const t = ((key: string, values?: Record<string, string>) =>
  values ? `${key}|${Object.values(values).join('|')}` : key) as unknown as TFunction;

const activity = (event: string, properties = {}, actor = {}): SupportTicketActivity => ({
  id: 1,
  event,
  actor: { type: 'staff', id: 3, name: 'Sara', ...actor },
  properties,
  created_at: '2026-12-28T10:40:00.000000Z',
});
const sara = { id: 3, name: 'Sara' };
const omar = { id: 7, name: 'Omar' };

describe('activityText', () => {
  it('tells an automatic claim from a manual one', () => {
    expect(activityText(t, activity('claimed', { to: sara, auto: true }))).toBe('st_act_claimed_auto|Sara');
    expect(activityText(t, activity('claimed', { to: sara }))).toBe('st_act_claimed|Sara');
  });

  it('names both sides of a hand-over', () => {
    expect(activityText(t, activity('assigned', { from: sara, to: omar }))).toBe('st_act_reassigned|Sara|Sara|Omar');
    expect(activityText(t, activity('assigned', { to: omar }))).toBe('st_act_assigned|Sara|Omar');
    expect(activityText(t, activity('taken_over', { from: omar, to: sara }))).toBe('st_act_taken_over|Sara|Omar');
  });

  it('labels stages, the customer and the system', () => {
    expect(
      activityText(t, activity('stage_changed', { from: 'resolved', to: 'in_progress', auto: true }, { type: 'client', id: null, name: null }))
    ).toBe('st_act_stage_changed_auto|st_act_actor_client|st_stage_resolved|st_stage_in_progress');
    expect(
      activityText(t, activity('closed', { reason: 'client_account_deleted' }, { type: 'system', id: null, name: null }))
    ).toBe('st_act_closed_account_deleted|st_act_actor_system');
  });

  it('shows an unknown event instead of failing', () => {
    expect(activityText(t, activity('something_new'))).toBe('Sara: something_new');
  });
});
