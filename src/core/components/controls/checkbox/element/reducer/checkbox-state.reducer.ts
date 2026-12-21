type CheckboxState =
  { kind: 'unchecked'; checked: false } | { kind: 'checked'; checked: true } | { kind: 'mixed'; checked: boolean };

type CheckboxAction =
  { type: 'change'; checked: boolean } | { type: 'resolve'; checked: boolean | undefined; indeterminate: boolean };

export const checkboxStateReducer = (state: CheckboxState, action: CheckboxAction): CheckboxState => {
  const checked = action.checked ?? state.checked;

  if (action.type === 'resolve' && action.indeterminate) {
    return state.kind === 'mixed' && state.checked === checked ? state : { kind: 'mixed', checked };
  }

  if (checked) {
    return state.kind === 'checked' ? state : { kind: 'checked', checked: true };
  }

  return state.kind === 'unchecked' ? state : { kind: 'unchecked', checked: false };
};
