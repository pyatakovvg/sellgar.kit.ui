import type { ITreeEntry } from '../../tree';

export interface ITreeSelectionState {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  availableCount: number;
}

export interface ITreeSelectionStrategy {
  getOptions<TOption>(entries: readonly ITreeEntry<TOption>[]): readonly ITreeEntry<TOption>[];
  getTargets<TOption>(entries: readonly ITreeEntry<TOption>[], id?: string): readonly ITreeEntry<TOption>[];
  getStates<TOption>(
    entries: readonly ITreeEntry<TOption>[],
    selectedIds: ReadonlySet<string>,
  ): ReadonlyMap<string, ITreeSelectionState>;
}
