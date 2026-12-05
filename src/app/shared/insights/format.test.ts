import { describe, expect, it } from 'vitest';
import {
  daysBetween,
  describeRate,
  formatInterval,
  formatPercent,
  humanize,
  isRate,
  lastDaysRange,
  validateRange,
} from './format';

describe('insights format helpers', () => {
  it('formats percentages and intervals', () => {
    expect(formatPercent(0.4213)).toBe('42.1%');
    expect(formatPercent(null)).toBe('—');
    expect(formatInterval(0.31, 0.54)).toBe('31.0–54.0%');
    expect(formatInterval(null, 0.5)).toBeNull();
  });

  it('describes a rate with its interval and sample size', () => {
    expect(
      describeRate({ n: 120, successes: 50, rate: 0.4167, low: 0.33, high: 0.5 })
    ).toBe('41.7% (33.0–50.0%) · n=120');
    expect(describeRate({ n: 0, successes: 0, rate: null, low: null, high: null })).toBe('—');
  });

  it('tells a numeric rate from the note variant', () => {
    expect(isRate({ n: 3, successes: 1, rate: 0.33, low: 0.1, high: 0.7 })).toBe(true);
    expect(isRate({ n: 3, rate: null, low: null, high: null, note: 'Too few' })).toBe(false);
    expect(isRate(null)).toBe(false);
  });

  it('humanizes API codes', () => {
    expect(humanize('no_doctor_available')).toBe('No doctor available');
    expect(humanize(null)).toBe('—');
  });

  it('builds a default range that includes today', () => {
    const range = lastDaysRange(30, new Date(2026, 8, 20));
    expect(range).toEqual({ from: '2026-08-22', to: '2026-09-20' });
    expect(daysBetween(range.from, range.to)).toBe(29);
  });

  it('validates the period against the API limits', () => {
    expect(validateRange('2026-01-01', '2026-01-31')).toBeNull();
    expect(validateRange('2026-02-01', '2026-01-01')).toBe('order');
    expect(validateRange('2025-01-01', '2026-06-01')).toBe('too_long');
    expect(validateRange('2025-09-20', '2026-09-20')).toBeNull(); // exactly 365 days
    expect(validateRange(undefined, '2026-01-01')).toBeNull();
  });
});
