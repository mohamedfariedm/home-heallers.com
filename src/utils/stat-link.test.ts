import { describe, expect, it } from 'vitest';
import { statLinkToHref, withSourceCampaigns } from './stat-link';

const API = 'https://api.test/api/admin';

describe('statLinkToHref', () => {
  it('keeps the filter and dates on the page the card is on', () => {
    expect(
      statLinkToHref(`${API}/reservations?filter=collected&date_from=2026-12-01`, '/en/reservations')
    ).toBe('/en/reservations?filter=collected&date_from=2026-12-01');
  });

  it('marks links without dates as all time', () => {
    expect(statLinkToHref(`${API}/reservations?filter=upcoming_sessions`, '/reservations')).toBe(
      '/reservations?filter=upcoming_sessions&all_dates=1'
    );
  });

  it('sends clients links to the clients page', () => {
    expect(statLinkToHref(`${API}/clients?filter=multiple_bookings`, '/reservations')).toBe(
      '/clients?filter=multiple_bookings'
    );
  });

  it('has no target without a link', () => {
    expect(statLinkToHref(undefined, '/reservations')).toBeUndefined();
  });
});

describe('withSourceCampaigns', () => {
  it('uses null for the unspecified source', () => {
    const url = new URL(withSourceCampaigns(`${API}/reservations`, ['google', null]) as string);
    expect(url.searchParams.get('source_campaign_equal')).toBe('google,null');
  });

  it('has no target when nothing is checked', () => {
    expect(withSourceCampaigns(`${API}/reservations`, [])).toBeUndefined();
  });
});
