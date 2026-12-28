import { describe, expect, it } from 'vitest';
import {
  buildNeverFollowedUpQuery,
  elapsedDaysHours,
  resolveCustomerSupportView,
  toNeverFollowedUpTabParams,
} from './support-view';

const now = new Date(2026, 11, 28, 12);

describe('resolveCustomerSupportView', () => {
  it('defaults to kanban', () => {
    expect(resolveCustomerSupportView(null)).toBe('kanban');
    expect(resolveCustomerSupportView('other')).toBe('kanban');
    expect(resolveCustomerSupportView('table')).toBe('table');
    expect(resolveCustomerSupportView('never_followed_up')).toBe('never_followed_up');
  });
});

describe('buildNeverFollowedUpQuery', () => {
  it('keeps the page filters and adds the flag the card counts on', () => {
    const query = new URLSearchParams(
      buildNeverFollowedUpQuery(
        new URLSearchParams(
          'view=never_followed_up&page=2&type=marketing&source_campaign_equal=google&assigned_to_id=7&date_from=2026-12-01&date_to=2026-12-10'
        ),
        'operation',
        now
      )
    );

    expect(Object.fromEntries(query)).toEqual({
      page: '2',
      limit: '25',
      type: 'operation',
      never_followed_up: '1',
      source_campaign_equal: 'google',
      assigned_to_id: '7',
      date_from: '2026-12-01',
      date_to: '2026-12-10',
    });
  });

  it('uses the same default dates as the kanban, and none for all time', () => {
    const defaults = new URLSearchParams(
      buildNeverFollowedUpQuery(new URLSearchParams(), 'marketing', now)
    );
    expect(defaults.get('date_from')).toBe('2026-12-01');
    expect(defaults.get('date_to')).toBe('2026-12-28');

    const allTime = new URLSearchParams(
      buildNeverFollowedUpQuery(new URLSearchParams('all_dates=1&page=x'), 'marketing', now)
    );
    expect(allTime.has('date_from')).toBe(false);
    expect(allTime.get('page')).toBe('1');
  });
});

describe('toNeverFollowedUpTabParams', () => {
  it('opens the tab without leaking the flag to the other tabs', () => {
    const params = toNeverFollowedUpTabParams(
      new URLSearchParams('never_followed_up=1&city_equal=Riyadh')
    );
    expect(params.toString()).toBe('city_equal=Riyadh&view=never_followed_up');
  });
});

describe('elapsedDaysHours', () => {
  it('splits the wait into days and hours', () => {
    const at = new Date('2026-12-28T12:00:00Z');
    expect(elapsedDaysHours('2026-12-26T09:30:00Z', at)).toEqual({ days: 2, hours: 2 });
    expect(elapsedDaysHours('2026-12-29T00:00:00Z', at)).toEqual({ days: 0, hours: 0 });
    expect(elapsedDaysHours(null, at)).toBeNull();
    expect(elapsedDaysHours('nope', at)).toBeNull();
  });
});
