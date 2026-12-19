import { describe, expect, it } from 'vitest';
import {
  ACTUAL_PAYMENT_METHOD_OPTIONS,
  actualPaymentMethodLabel,
  describeActualPaymentMethod,
} from './actual-payment-method';

describe('describeActualPaymentMethod', () => {
  it('shows the reported method', () => {
    const payment = { payment_gateway: 'Telr', actual_payment_method: 'apple_pay' };
    expect(describeActualPaymentMethod(payment)).toBe('Apple Pay');
    expect(describeActualPaymentMethod({ ...payment, actual_payment_method: 'mada' }, 'ar')).toBe('مدى');
  });

  it('never guesses when only the gateway is known', () => {
    expect(describeActualPaymentMethod({ payment_gateway: 'Telr', actual_payment_method: null })).toBe('Not reported');
  });

  it('is empty when nothing is recorded or the API is older', () => {
    expect(describeActualPaymentMethod({})).toBeNull();
    expect(describeActualPaymentMethod(undefined)).toBeNull();
  });

  it('labels methods it does not know yet', () => {
    expect(actualPaymentMethodLabel('new_wallet')).toBe('New Wallet');
  });

  it('offers "not reported" but not the report-only bucket as a filter', () => {
    const values = ACTUAL_PAYMENT_METHOD_OPTIONS.map((option) => option.value);
    expect(values).toContain('not_reported');
    expect(values).not.toContain('unspecified');
  });
});
