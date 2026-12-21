import cn from 'classnames';
import React from 'react';

import { CheckFillIcon, SubtractFillIcon } from '../../../../../icons';
import { checkboxStateReducer } from './reducer/checkbox-state.reducer';
import s from './default.module.css';

export interface IProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md';
  isIndeterminate?: boolean;
}

export const Element: React.FC<IProps> = ({ size = 'md', isIndeterminate, ...props }) => {
  const [uncontrolledState, dispatch] = React.useReducer(checkboxStateReducer, props.defaultChecked, (checked) =>
    checkboxStateReducer({ kind: 'unchecked', checked: false }, { type: 'change', checked: Boolean(checked) }),
  );
  const state = checkboxStateReducer(uncontrolledState, {
    type: 'resolve',
    checked: props.checked,
    indeterminate: Boolean(isIndeterminate),
  });
  const ariaChecked = state.kind === 'mixed' ? 'mixed' : props['aria-checked'];
  const classNameInput = cn(s.wrapper, {
    [s['size--medium']]: size === 'md',
    [s['size--small']]: size === 'sm',
    [s.checked]: state.kind === 'checked',
    [s.indeterminate]: state.kind === 'mixed',
    [s.disabled]: props.disabled,
  });

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    if (props.checked === undefined) {
      dispatch({ type: 'change', checked: event.currentTarget.checked });
    }

    props.onChange?.(event);
  };

  const handleRef: React.RefCallback<HTMLInputElement> = (input) => {
    if (!input) return;

    input.indeterminate = state.kind === 'mixed';

    if (props.checked !== undefined) return;

    if (input.checked !== uncontrolledState.checked) {
      dispatch({ type: 'change', checked: input.checked });
    }

    const form = input.form;
    const handleReset = (event: Event): void => {
      queueMicrotask(() => {
        if (!event.defaultPrevented && input.isConnected) {
          dispatch({ type: 'change', checked: input.checked });
        }
      });
    };

    form?.addEventListener('reset', handleReset);

    return () => {
      form?.removeEventListener('reset', handleReset);
    };
  };

  return (
    <div className={s.container}>
      <input
        {...props}
        ref={handleRef}
        type={'checkbox'}
        aria-checked={ariaChecked}
        className={s.input}
        data-qa={'checkbox.element'}
        onChange={handleChange}
      />
      <div className={classNameInput}>
        <span className={s.icon} data-qa={'checkbox.element.icon'}>
          {state.kind === 'mixed' ? <SubtractFillIcon /> : <CheckFillIcon />}
        </span>
      </div>
    </div>
  );
};
