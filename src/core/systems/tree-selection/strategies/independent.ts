import type { ITreeSelectionState, ITreeSelectionStrategy } from './types';

export const INDEPENDENT_TREE_SELECTION_STRATEGY: ITreeSelectionStrategy = {
  getOptions: (entries) => entries,
  getTargets: (entries, id) => entries.filter((entry) => !entry.disabled && (id === void 0 || entry.id === id)),
  getStates: (entries, selectedIds) => {
    const states = new Map<string, ITreeSelectionState>(
      entries.map((entry) => [
        entry.id,
        {
          checked: selectedIds.has(entry.id),
          indeterminate: false,
          disabled: entry.disabled,
          availableCount: 0,
        },
      ]),
    );

    for (let index = entries.length - 1; index >= 0; index--) {
      const entry = entries[index];
      if (entry === void 0 || entry.disabled || entry.parentId === void 0) continue;
      const state = states.get(entry.id);
      const parent = states.get(entry.parentId);
      if (state !== void 0 && parent !== void 0) parent.availableCount += state.availableCount + 1;
    }

    return states;
  },
};
