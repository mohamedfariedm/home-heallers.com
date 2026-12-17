import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import type { SupportTicket, SupportTicketContext } from '@/types/support-tickets';
import {
  cameBackFromElsewhere,
  contextLabel,
  contextSummary,
  deviceSummary,
  extraEntries,
  hasContextDetails,
} from './context';
import { mergeTicket } from './utils';

const DICT: Record<string, string> = {
  st_ctx_screen_payment_result: 'Payment result',
  st_ctx_reservation_no: 'Reservation #{{id}}',
};

const t = ((key: string, options?: Record<string, unknown>) => {
  const text = DICT[key] ?? key;
  return text.replace(/\{\{(\w+)\}\}/g, (_, name) => String(options?.[name] ?? ''));
}) as unknown as TFunction;

function ctx(overrides: Partial<SupportTicketContext> = {}): SupportTicketContext {
  return {
    id: 1,
    is_origin: true,
    channel: 'mobile',
    screen: null,
    screen_label: null,
    action: null,
    action_label: null,
    entry_point: null,
    entry_point_label: null,
    category: null,
    service: null,
    package: null,
    doctor: null,
    city: null,
    reservation: null,
    extra: null,
    page_url: null,
    device: null,
    at: '2026-12-16T09:41:12.000000Z',
    ...overrides,
  };
}

describe('contextLabel', () => {
  it('prefers the dashboard translation', () => {
    expect(contextLabel(t, 'screen', 'payment_result', 'نتيجة الدفع')).toBe('Payment result');
  });

  it('falls back to the API label, then to the humanized name', () => {
    expect(contextLabel(t, 'screen', 'new_offer_wizard', 'From API')).toBe('From API');
    expect(contextLabel(t, 'screen', 'new_offer_wizard')).toBe('New offer wizard');
    expect(contextLabel(t, 'screen', null)).toBeNull();
  });
});

describe('contextSummary', () => {
  it('joins the screen with the most specific record', () => {
    const doctor = ctx({ screen: 'payment_result', doctor: { id: 41, name: 'Dr. Mona' } });
    expect(contextSummary(t, doctor)).toBe('Payment result · Dr. Mona');

    const withReservation = ctx({
      screen: 'payment_result',
      doctor: { id: 41, name: 'Dr. Mona' },
      reservation: {
        id: 5521,
        exists: true,
        status: 'pending',
        payment_status: null,
        payment_method: null,
        total_amount: null,
        created_at: null,
      },
    });
    expect(contextSummary(t, withReservation)).toBe('Payment result · Reservation #5521');
  });

  it('shows the id of a deleted record and the page url for website tickets', () => {
    expect(contextSummary(t, ctx({ doctor: { id: 9, name: null } }))).toBe('#9');
    expect(contextSummary(t, ctx({ channel: 'website', page_url: 'https://x.test/ar' }))).toBe('https://x.test/ar');
  });

  it('is null for an empty or missing context', () => {
    expect(contextSummary(t, ctx())).toBeNull();
    expect(contextSummary(t, null)).toBeNull();
  });
});

describe('details helpers', () => {
  it('detects an empty origin', () => {
    expect(hasContextDetails(ctx())).toBe(false);
    expect(hasContextDetails(ctx({ extra: {} }))).toBe(false);
    expect(hasContextDetails(ctx({ device: { platform: 'ios' } }))).toBe(true);
  });

  it('formats the device and the extra pairs', () => {
    const context = ctx({
      device: { platform: 'ios', os_version: '17.4', device_model: 'iPhone 15 Pro', app_version: '3.4.0', app_build: 120 },
      extra: { error_code: 'declined', retry: false, amount: 250, empty: '' },
    });
    expect(deviceSummary(context)).toBe('iOS 17.4 · iPhone 15 Pro · app 3.4.0 (120)');
    expect(extraEntries(context)).toEqual([
      ['error_code', 'declined'],
      ['retry', 'false'],
      ['amount', '250'],
    ]);
  });

  it('knows when the customer came back from somewhere else', () => {
    expect(cameBackFromElsewhere(ctx({ id: 1 }), ctx({ id: 1 }))).toBe(false);
    expect(cameBackFromElsewhere(ctx({ id: 1 }), ctx({ id: 2, is_origin: false }))).toBe(true);
    expect(cameBackFromElsewhere(null, null)).toBe(false);
  });
});

describe('mergeTicket and context history', () => {
  const origin = ctx({ id: 1, screen: 'home' });
  const prev = { id: 7, context: origin, latest_context: origin, context_history: [origin] } as SupportTicket;

  it('adds a new visit from a realtime payload to the history', () => {
    const visit = ctx({ id: 2, is_origin: false, screen: 'doctor_details' });
    const merged = mergeTicket(prev, { latest_context: visit });
    expect(merged.context_history?.map((c) => c.id)).toEqual([1, 2]);
  });

  it('does not duplicate a known visit nor invent a history', () => {
    expect(mergeTicket(prev, { latest_context: origin }).context_history).toHaveLength(1);
    expect(mergeTicket({ id: 7 } as SupportTicket, { latest_context: origin }).context_history).toBeUndefined();
  });
});
