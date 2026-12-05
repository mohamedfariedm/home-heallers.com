import { describe, expect, it } from 'vitest';
import {
  EMPTY_SELECTION,
  isRowSelected,
  pageSelectionState,
  selectedCount,
  toggleRow,
  togglePageRows,
  type RegionSelectionState,
} from './use-region-selection';
import {
  EMPTY_BULK_FORM,
  buildBulkFields,
  mapServerBulkErrors,
  validateBulkForm,
} from './bulk-validation';

describe('region selection', () => {
  it('toggles individual rows and counts them', () => {
    let s = toggleRow(EMPTY_SELECTION, 1);
    s = toggleRow(s, 2);
    expect(selectedCount(s, 50)).toBe(2);
    s = toggleRow(s, 1);
    expect(isRowSelected(s, 1)).toBe(false);
    expect(selectedCount(s, 50)).toBe(1);
  });

  it('selects and clears a whole page, keeping other pages', () => {
    let s = toggleRow(EMPTY_SELECTION, 99);
    s = togglePageRows(s, [1, 2, 3], true);
    expect(pageSelectionState(s, [1, 2, 3])).toBe('all');
    s = toggleRow(s, 2);
    expect(pageSelectionState(s, [1, 2, 3])).toBe('some');
    s = togglePageRows(s, [1, 2, 3], false);
    expect(pageSelectionState(s, [1, 2, 3])).toBe('none');
    expect(isRowSelected(s, 99)).toBe(true);
  });

  it('in allMatching mode unticking a row excludes it from the count', () => {
    let s: RegionSelectionState = { ids: [], allMatching: true, excluded: [] };
    expect(selectedCount(s, 87)).toBe(87);
    s = toggleRow(s, 5);
    expect(isRowSelected(s, 5)).toBe(false);
    expect(selectedCount(s, 87)).toBe(86);
    s = togglePageRows(s, [5, 6], false);
    expect(selectedCount(s, 87)).toBe(85);
    s = togglePageRows(s, [5, 6], true);
    expect(selectedCount(s, 87)).toBe(87);
  });
});

describe('bulk validation', () => {
  it('requires at least one section', () => {
    expect(validateBulkForm(EMPTY_BULK_FORM).fields).toBe('none_selected');
  });

  it('validates notification text for both languages', () => {
    const errors = validateBulkForm({
      ...EMPTY_BULK_FORM,
      notifyOn: true,
      pushTitle: { ar: '', en: 'x'.repeat(101) },
      pushBody: { ar: 'ok', en: 'ok' },
    });
    expect(errors['push_title.ar']).toBe('required');
    expect(errors['push_title.en']).toBe('too_long');
    expect(errors['push_body.ar']).toBeUndefined();
  });

  it('requires a coupon when the coupon section is on', () => {
    expect(
      validateBulkForm({ ...EMPTY_BULK_FORM, couponOn: true }).market_coupon_id
    ).toBe('coupon_required');
    expect(
      validateBulkForm({ ...EMPTY_BULK_FORM, couponOn: true, couponId: 'c-1' })
        .market_coupon_id
    ).toBeUndefined();
  });

  it('validates priority and a future expiry', () => {
    const now = Date.parse('2026-01-01T00:00:00Z');
    const errors = validateBulkForm(
      {
        ...EMPTY_BULK_FORM,
        priorityOn: true,
        priority: '1.5',
        expiresOn: true,
        expiresAt: new Date('2025-12-31T00:00:00Z'),
      },
      now
    );
    expect(errors.priority).toBe('priority_invalid');
    expect(errors.expires_at).toBe('expires_future');
  });

  it('only sends the enabled sections', () => {
    const fields = buildBulkFields({
      ...EMPTY_BULK_FORM,
      priorityOn: true,
      priority: '10',
      couponOn: true,
      couponId: 'c-1',
      expiresOn: true,
      noExpiry: true,
    });
    expect(fields).toEqual({
      priority: 10,
      market_coupon_id: 'c-1',
      expires_at: null,
    });
    expect('push_title' in fields).toBe(false);
  });

  it('maps server errors to form keys', () => {
    const { fieldMessages, general } = mapServerBulkErrors({
      'fields.push_title.ar': ['too long'],
      ids: ['bad ids'],
    });
    expect(fieldMessages['push_title.ar']).toBe('too long');
    expect(general).toBe('bad ids');
  });
});
