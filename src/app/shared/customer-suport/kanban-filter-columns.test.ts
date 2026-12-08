import { describe, expect, it } from 'vitest';
import { isFilterParamOfColumn } from './kanban-filter-columns';

describe('isFilterParamOfColumn', () => {
  it('does not read a reason_call param as a reason filter', () => {
    expect(isFilterParamOfColumn('reason_call_equal', 'reason')).toBe(false);
    expect(isFilterParamOfColumn('reason_call_equal', 'reason_call')).toBe(true);
    expect(isFilterParamOfColumn('reason_contain', 'reason')).toBe(true);
  });
});
