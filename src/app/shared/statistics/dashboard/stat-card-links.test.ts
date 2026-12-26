import { describe, expect, it } from 'vitest';
import { STAT_CARD_FORMULAS } from './stat-card-formulas';
import { buildStatCardTargets } from './stat-card-links';

const dates = { date_from: '2026-12-01', date_to: '2026-12-26' };

describe('buildStatCardTargets', () => {
  it('explains and links every home card', () => {
    const targets = buildStatCardTargets(dates);
    expect(Object.keys(targets).sort()).toEqual(Object.keys(STAT_CARD_FORMULAS).sort());
    Object.values(targets).forEach((t) => expect(t.href || t.links?.length).toBeTruthy());
  });

  it('carries the home filters', () => {
    const href = buildStatCardTargets({ ...dates, doctor_id: '7', source_campaigns: ['google'] })[
      'Total Revenue'
    ].href as string;
    const params = new URLSearchParams(href.split('?')[1]);
    expect(Object.fromEntries(params)).toEqual({
      ...dates,
      doctor_id_equal: '7',
      source_campaign_equal: 'google',
      filter: 'collected',
    });
  });

  it('marks all time when no dates are chosen', () => {
    expect(buildStatCardTargets({})['Total Reservations'].href).toBe('/reservations?all_dates=1');
  });

  it('opens one lead page when the type filter leaves one', () => {
    const targets = buildStatCardTargets({ ...dates, customer_support_types: ['marketing'] });
    expect(targets['Total Leads'].href).toContain('/customer-supports-marketing-kanban?');
  });

  it('does not open invoices for filters the invoices page lacks', () => {
    expect(buildStatCardTargets({ ...dates, center_id: '3' })['Total Invoices'].href).toBeUndefined();
  });
});
