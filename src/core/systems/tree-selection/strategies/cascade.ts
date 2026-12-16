import { getSelectableTreeLeaves, getTreeSelectionStates } from '../helpers';

import type { ITreeSelectionStrategy } from './types';

export const CASCADE_TREE_SELECTION_STRATEGY: ITreeSelectionStrategy = {
  getOptions: (entries) => entries.filter((entry) => entry.childrenIds.length === 0),
  getTargets: getSelectableTreeLeaves,
  getStates: (entries, selectedIds) => {
    const states = getTreeSelectionStates(entries, selectedIds);
    return new Map(
      entries.map((entry) => {
        const state = states.get(entry.id);
        const total = state?.total ?? 0;
        const selected = state?.selected ?? 0;
        return [
          entry.id,
          {
            checked: selectedIds.has(entry.id) || (total > 0 && selected === total),
            indeterminate: selected > 0 && selected < total,
            disabled: entry.disabled || total === 0,
            availableCount: total,
          },
        ];
      }),
    );
  },
};
