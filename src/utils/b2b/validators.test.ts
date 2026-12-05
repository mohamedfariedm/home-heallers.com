import { describe, expect, it } from 'vitest';
import {
  crFieldLabel,
  isValidAdditionalNumber,
  isValidBuildingNumber,
  isValidCenterCode,
  isValidCrNumber,
  isValidCrOrLicense,
  isValidPostalCode,
  isValidVatNumber,
} from './validators';

describe('isValidVatNumber', () => {
  it('accepts 15 digits starting and ending with 3', () => {
    expect(isValidVatNumber('310500448400003')).toBe(true);
  });

  it('rejects wrong length or wrong edges', () => {
    expect(isValidVatNumber('31050044840000')).toBe(false);
    expect(isValidVatNumber('210500448400003')).toBe(false);
    expect(isValidVatNumber('310500448400002')).toBe(false);
    expect(isValidVatNumber('')).toBe(false);
    expect(isValidVatNumber(null)).toBe(false);
  });
});

describe('isValidCrNumber / isValidCrOrLicense', () => {
  it('requires 10 digits for non-charity', () => {
    expect(isValidCrNumber('4031281879')).toBe(true);
    expect(isValidCrNumber('403128187')).toBe(false);
    expect(isValidCrOrLicense('4031281879', 'medical_center')).toBe(true);
    expect(isValidCrOrLicense('ABC', 'insurance')).toBe(false);
  });

  it('allows NCNP-style license for charity', () => {
    expect(isValidCrOrLicense('NCNP-12345', 'charity')).toBe(true);
    expect(isValidCrOrLicense('1234567890', 'charity')).toBe(true);
    expect(isValidCrOrLicense('', 'charity')).toBe(false);
  });
});

describe('national address digits', () => {
  it('validates building (4), postal (5), additional (4)', () => {
    expect(isValidBuildingNumber('1234')).toBe(true);
    expect(isValidBuildingNumber('123')).toBe(false);
    expect(isValidPostalCode('12345')).toBe(true);
    expect(isValidPostalCode('1234')).toBe(false);
    expect(isValidAdditionalNumber('5678')).toBe(true);
    expect(isValidAdditionalNumber('567')).toBe(false);
  });
});

describe('isValidCenterCode / crFieldLabel', () => {
  it('accepts codes up to 20 chars', () => {
    expect(isValidCenterCode('CTR01')).toBe(true);
    expect(isValidCenterCode('')).toBe(false);
    expect(isValidCenterCode('x'.repeat(21))).toBe(false);
  });

  it('switches CR label for charity', () => {
    expect(crFieldLabel('charity')).toBe('NCNP license number');
    expect(crFieldLabel('partner')).toBe('CR number');
  });
});
