import { atom } from 'jotai';
import type { RegionSelectionState } from './use-region-selection';

/**
 * Shared between the table (row shimmer / flash) and the bulk modal, which is
 * rendered by the global modal container and cannot receive page props.
 */
export interface GeoBulkJob {
  phase: 'idle' | 'running';
  /** Rows the running job touches. */
  scope: RegionSelectionState | null;
  /** Rows to flash green after a successful job. */
  flash: RegionSelectionState | null;
}

export const geoBulkJobAtom = atom<GeoBulkJob>({
  phase: 'idle',
  scope: null,
  flash: null,
});

export function scopeIncludes(
  scope: RegionSelectionState | null,
  id: number
): boolean {
  if (!scope) return false;
  return scope.allMatching
    ? !scope.excluded.includes(id)
    : scope.ids.includes(id);
}
