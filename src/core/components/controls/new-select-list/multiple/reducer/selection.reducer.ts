export type SelectionAction<TKey> =
  | { type: 'toggle'; key: TKey }
  | { type: 'toggle-all'; keys: readonly TKey[] }
  | { type: 'set'; keys: readonly TKey[]; checked: boolean };

export const selectionReducer = <TKey>(value: readonly TKey[], action: SelectionAction<TKey>): TKey[] => {
  switch (action.type) {
    case 'toggle': {
      const selected = new Set(value);

      if (selected.delete(action.key)) {
        return value.filter((key) => selected.has(key));
      }

      return [...value, action.key];
    }
    case 'toggle-all': {
      const selected = new Set(value);

      return selectionReducer(value, {
        type: 'set',
        keys: action.keys,
        checked: action.keys.some((key) => !selected.has(key)),
      });
    }
    case 'set': {
      if (action.checked) {
        return [...new Set([...value, ...action.keys])];
      }

      const removed = new Set(action.keys);

      return value.filter((key) => !removed.has(key));
    }
  }
};
