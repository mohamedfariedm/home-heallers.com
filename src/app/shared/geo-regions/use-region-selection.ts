import { useCallback, useMemo, useState } from 'react';

/**
 * Selection model for the geo regions table.
 *
 * - `ids` mode: the admin ticked specific rows (can span pages).
 * - `allMatching` mode: "select all N regions matching the filter". Rows the
 *   admin then unticks go to `excluded`.
 */
export interface RegionSelectionState {
  ids: number[];
  allMatching: boolean;
  excluded: number[];
}

export const EMPTY_SELECTION: RegionSelectionState = {
  ids: [],
  allMatching: false,
  excluded: [],
};

export function isRowSelected(
  state: RegionSelectionState,
  id: number
): boolean {
  return state.allMatching
    ? !state.excluded.includes(id)
    : state.ids.includes(id);
}

export function selectedCount(
  state: RegionSelectionState,
  total: number
): number {
  return state.allMatching
    ? Math.max(0, total - state.excluded.length)
    : state.ids.length;
}

export function toggleRow(
  state: RegionSelectionState,
  id: number
): RegionSelectionState {
  if (state.allMatching) {
    return {
      ...state,
      excluded: state.excluded.includes(id)
        ? state.excluded.filter((x) => x !== id)
        : [...state.excluded, id],
    };
  }
  return {
    ...state,
    ids: state.ids.includes(id)
      ? state.ids.filter((x) => x !== id)
      : [...state.ids, id],
  };
}

/** Tick / untick every row of the current page. */
export function togglePageRows(
  state: RegionSelectionState,
  pageIds: number[],
  select: boolean
): RegionSelectionState {
  if (state.allMatching) {
    return {
      ...state,
      excluded: select
        ? state.excluded.filter((x) => !pageIds.includes(x))
        : Array.from(new Set([...state.excluded, ...pageIds])),
    };
  }
  return {
    ...state,
    ids: select
      ? Array.from(new Set([...state.ids, ...pageIds]))
      : state.ids.filter((x) => !pageIds.includes(x)),
  };
}

export function pageSelectionState(
  state: RegionSelectionState,
  pageIds: number[]
): 'none' | 'some' | 'all' {
  if (pageIds.length === 0) return 'none';
  const selected = pageIds.filter((id) => isRowSelected(state, id)).length;
  if (selected === 0) return 'none';
  return selected === pageIds.length ? 'all' : 'some';
}

export function useRegionSelection() {
  const [state, setState] = useState<RegionSelectionState>(EMPTY_SELECTION);

  const toggle = useCallback(
    (id: number) => setState((s) => toggleRow(s, id)),
    []
  );
  const togglePage = useCallback(
    (pageIds: number[], select: boolean) =>
      setState((s) => togglePageRows(s, pageIds, select)),
    []
  );
  const selectAllMatching = useCallback(
    () => setState({ ids: [], allMatching: true, excluded: [] }),
    []
  );
  const clear = useCallback(() => setState(EMPTY_SELECTION), []);

  return useMemo(
    () => ({ state, toggle, togglePage, selectAllMatching, clear }),
    [state, toggle, togglePage, selectAllMatching, clear]
  );
}
