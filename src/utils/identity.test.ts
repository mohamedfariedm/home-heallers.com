import { describe, expect, it } from 'vitest';
import { isValidIdentityNumber, normalizeIdentityNumber, statedIdentityType } from './identity';

describe('identity numbers', () => {
  it('normalizes digits, spaces, dashes and case', () => {
    expect(normalizeIdentityNumber('٢٠١ ١١-a')).toBe('20111A');
  });

  it.each([
    ['1011111112', '', true],
    ['2011111112', null, true],
    ['A1234567', '', false],
    ['A1234567', 'passport', true],
    ['NOTHING', 'passport', false],
    ['784-1990-1234567-1', 'gcc_id', true],
    ['A1234567', 'gcc_id', false],
    ['4158935975', 'visa', true],
    ['4158935975', '', false],
    ['2222222222', '', false],
    ['', 'passport', true],
  ])('%s as %s is valid: %s', (number, type, expected) => {
    expect(isValidIdentityNumber(number, type)).toBe(expected);
  });

  it('only keeps the types staff must state', () => {
    expect(statedIdentityType('iqama')).toBe('');
    expect(statedIdentityType('passport')).toBe('passport');
  });
});
