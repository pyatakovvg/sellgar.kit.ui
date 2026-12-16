import React from 'react';

import { SelectOption } from '../../navigation/select-option';
import { Typography } from '../../content/typography';

import cn from 'classnames';
import s from './default.module.css';

export interface ISelectListProps<T extends Record<string, any>, K extends keyof T> {
  disabled?: boolean;
  empty?: React.ReactNode;
  optionKey: K;
  optionValue: K;
  options: readonly T[];
  templateOption?(option: T): React.ReactNode;
  value?: T[K];
  onChange?: (value: T[K] | undefined) => void;
}

const findNextEnabledIndex = <T extends Record<string, any>>(
  options: readonly T[],
  startIndex: number,
  direction: 1 | -1,
): number | null => {
  if (options.length === 0) {
    return null;
  }

  for (let offset = 1; offset <= options.length; offset++) {
    const index = (startIndex + offset * direction + options.length) % options.length;
    const option = options[index];

    if (option !== void 0 && option.disabled !== true) {
      return index;
    }
  }

  return null;
};

const renderDefaultEmpty = (): React.ReactNode => (
  <div className={s.empty}>
    <Typography size={'caption-l'} weight={'medium'}>
      <p className={s.emptyText}>Нет данных</p>
    </Typography>
  </div>
);

export const SelectList = <T extends Record<string, any>, K extends keyof T>({
  disabled = false,
  empty,
  optionKey,
  optionValue,
  options,
  templateOption,
  value,
  onChange,
}: ISelectListProps<T, K>): React.ReactElement => {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [uncontrolledValue, setUncontrolledValue] = React.useState<T[K] | undefined>(value);
  const optionRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const isControlled = value !== void 0;
  const selectedValue = isControlled ? value : uncontrolledValue;

  React.useEffect(() => {
    if (isControlled) {
      setUncontrolledValue(value);
    }
  }, [isControlled, value]);

  const focusOption = React.useCallback((index: number | null): void => {
    if (index === null) {
      return;
    }

    optionRefs.current[index]?.focus();
  }, []);

  const handleChange = React.useCallback(
    (option: T): void => {
      if (disabled || option.disabled === true) {
        return;
      }

      const nextValue = option[optionKey];

      if (!isControlled) {
        setUncontrolledValue(nextValue);
      }

      onChange?.(nextValue);
    },
    [disabled, isControlled, onChange, optionKey],
  );

  const handleOptionKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, index: number, option: T): void => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleChange(option);
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        focusOption(findNextEnabledIndex(options, index, 1));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        focusOption(findNextEnabledIndex(options, index, -1));
      }
    },
    [focusOption, handleChange, options],
  );

  if (options.length === 0) {
    return (
      <div aria-disabled={disabled} className={s.wrapper} role={'listbox'}>
        {empty ?? renderDefaultEmpty()}
      </div>
    );
  }

  return (
    <div aria-disabled={disabled} className={s.wrapper} role={'listbox'}>
      {options.map((option, index) => {
        const optionDisabled = disabled || option.disabled === true;
        const optionSelected = Object.is(option[optionKey], selectedValue);
        const optionActive = activeIndex === index;

        return (
          <div
            aria-disabled={optionDisabled}
            aria-selected={optionSelected}
            className={s.option}
            key={String(option[optionKey])}
            ref={(element) => {
              optionRefs.current[index] = element;
            }}
            role={'option'}
            tabIndex={optionDisabled ? -1 : 0}
            onBlur={() => {
              if (activeIndex === index) {
                setActiveIndex(null);
              }
            }}
            onClick={() => {
              handleChange(option);
            }}
            onFocus={() => {
              if (!optionDisabled) {
                setActiveIndex(index);
              }
            }}
            onKeyDown={(event) => {
              handleOptionKeyDown(event, index, option);
            }}
            onMouseEnter={() => {
              if (!optionDisabled) {
                setActiveIndex(index);
              }
            }}
          >
            {templateOption ? (
              <div
                className={cn(s.container, {
                  [s.active]: optionActive,
                  [s.disabled]: optionDisabled,
                  [s.selected]: optionSelected,
                })}
              >
                <div className={s.content}>{templateOption(option)}</div>
              </div>
            ) : (
              <SelectOption
                active={optionActive}
                disabled={optionDisabled}
                label={String(option[optionValue])}
                selected={optionSelected}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
