import React from 'react';

import { Badge } from '../../status/badge';
import { Divider } from '../../layout/divider';
import { SelectOption } from '../../navigation/select-option';
import { Typography } from '../../content/typography';

import cn from 'classnames';
import s from './default.module.css';

const SELECT_ALL_VALUE = '__tiyn_multi_select_list_all__';

export interface IMultiSelectListProps<T extends Record<string, any>, K extends keyof T> {
  defaultValue?: readonly T[K][];
  disabled?: boolean;
  empty?: React.ReactNode;
  optionKey: K;
  optionValue: K;
  options: readonly T[];
  selectAllEnabled?: boolean;
  selectAllText?: string;
  templateOption?(option: T): React.ReactNode;
  value?: readonly T[K][];
  onChange?: (value: T[K][]) => void;
}

type TSelectAllItem = {
  kind: 'select-all';
};

type TOptionItem<T> = {
  item: T;
  kind: 'option';
};

type TListItem<T> = TOptionItem<T> | TSelectAllItem;

const createListItems = <T,>(options: readonly T[], selectAllEnabled: boolean): readonly TListItem<T>[] => {
  const items: TListItem<T>[] = [];

  if (selectAllEnabled) {
    items.push({ kind: 'select-all' });
  }

  for (const option of options) {
    items.push({
      item: option,
      kind: 'option',
    });
  }

  return items;
};

const getItemValue = <T extends Record<string, any>, K extends keyof T>(
  item: TListItem<T>,
  optionKey: K,
): T[K] | typeof SELECT_ALL_VALUE => {
  if (item.kind === 'select-all') {
    return SELECT_ALL_VALUE;
  }

  return item.item[optionKey];
};

const isItemDisabled = <T extends Record<string, any>>(
  item: TListItem<T>,
  disabled: boolean,
  options: readonly T[],
): boolean => {
  if (disabled) {
    return true;
  }

  if (item.kind === 'select-all') {
    for (const option of options) {
      if (option.disabled !== true) {
        return false;
      }
    }

    return true;
  }

  return item.item.disabled === true;
};

const findNextEnabledIndex = <T extends Record<string, any>>(
  items: readonly TListItem<T>[],
  options: readonly T[],
  startIndex: number,
  direction: 1 | -1,
  disabled: boolean,
): number | null => {
  if (items.length === 0) {
    return null;
  }

  for (let offset = 1; offset <= items.length; offset++) {
    const index = (startIndex + offset * direction + items.length) % items.length;
    const item = items[index];

    if (item !== void 0 && !isItemDisabled(item, disabled, options)) {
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

export const MultiSelectList = <T extends Record<string, any>, K extends keyof T>({
  defaultValue,
  disabled = false,
  empty,
  optionKey,
  optionValue,
  options,
  selectAllEnabled = true,
  selectAllText = 'Выбрать все',
  templateOption,
  value,
  onChange,
}: IMultiSelectListProps<T, K>): React.ReactElement => {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [uncontrolledValues, setUncontrolledValues] = React.useState<readonly T[K][]>(defaultValue ?? []);
  const optionRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const isControlled = value !== void 0;
  const selectedValues = value ?? uncontrolledValues;
  const items = React.useMemo(() => createListItems(options, selectAllEnabled), [options, selectAllEnabled]);
  const selectedValueSet = React.useMemo(() => new Set(selectedValues), [selectedValues]);
  const selectableValues = React.useMemo(() => {
    const nextSelectableValues: T[K][] = [];

    for (const option of options) {
      if (option.disabled === true) {
        continue;
      }

      nextSelectableValues.push(option[optionKey]);
    }

    return nextSelectableValues;
  }, [optionKey, options]);
  const selectedSelectableCount = React.useMemo(() => {
    let count = 0;

    for (const selectableValue of selectableValues) {
      if (selectedValueSet.has(selectableValue)) {
        count++;
      }
    }

    return count;
  }, [selectableValues, selectedValueSet]);
  const isAllSelected = selectableValues.length > 0 && selectedSelectableCount === selectableValues.length;
  const isPartiallySelected = selectedSelectableCount > 0 && !isAllSelected;

  const commitValues = React.useCallback(
    (nextValues: readonly T[K][]): void => {
      const nextSelectedValues = [...nextValues];

      if (!isControlled) {
        setUncontrolledValues(nextSelectedValues);
      }

      onChange?.(nextSelectedValues);
    },
    [isControlled, onChange],
  );

  const focusOption = React.useCallback((index: number | null): void => {
    if (index === null) {
      return;
    }

    optionRefs.current[index]?.focus();
  }, []);

  const handleSelect = React.useCallback(
    (option: T): void => {
      if (disabled || option.disabled === true) {
        return;
      }

      const nextValue = option[optionKey];
      const nextValues: T[K][] = [];
      let hasSelectedValue = false;

      for (const selectedValue of selectedValues) {
        if (Object.is(selectedValue, nextValue)) {
          hasSelectedValue = true;
          continue;
        }

        nextValues.push(selectedValue);
      }

      if (!hasSelectedValue) {
        nextValues.push(nextValue);
      }

      commitValues(nextValues);
    },
    [commitValues, disabled, optionKey, selectedValues],
  );

  const handleSelectAll = React.useCallback((): void => {
    if (disabled) {
      return;
    }

    if (isAllSelected) {
      commitValues([]);
      return;
    }

    commitValues(selectableValues);
  }, [commitValues, disabled, isAllSelected, selectableValues]);

  const handleItemSelect = React.useCallback(
    (item: TListItem<T>): void => {
      if (item.kind === 'select-all') {
        handleSelectAll();
        return;
      }

      handleSelect(item.item);
    },
    [handleSelect, handleSelectAll],
  );

  const handleOptionKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, index: number, item: TListItem<T>): void => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleItemSelect(item);
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        focusOption(findNextEnabledIndex(items, options, index, 1, disabled));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        focusOption(findNextEnabledIndex(items, options, index, -1, disabled));
      }
    },
    [disabled, focusOption, handleItemSelect, items, options],
  );

  if (options.length === 0) {
    return (
      <div aria-disabled={disabled} aria-multiselectable={true} className={s.wrapper} role={'listbox'}>
        {empty ?? renderDefaultEmpty()}
      </div>
    );
  }

  return (
    <div aria-disabled={disabled} aria-multiselectable={true} className={s.wrapper} role={'listbox'}>
      {items.map((item, index) => {
        const itemValue = getItemValue(item, optionKey);
        const itemDisabled = isItemDisabled(item, disabled, options);
        const itemActive = activeIndex === index;
        const itemSelected =
          item.kind === 'select-all'
            ? isAllSelected || isPartiallySelected
            : selectedValueSet.has(item.item[optionKey]);

        return (
          <React.Fragment key={String(itemValue)}>
            <div
              aria-disabled={itemDisabled}
              aria-selected={itemSelected}
              className={s.option}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              role={'option'}
              tabIndex={itemDisabled ? -1 : 0}
              onBlur={() => {
                if (activeIndex === index) {
                  setActiveIndex(null);
                }
              }}
              onClick={() => {
                handleItemSelect(item);
              }}
              onFocus={() => {
                if (!itemDisabled) {
                  setActiveIndex(index);
                }
              }}
              onKeyDown={(event) => {
                handleOptionKeyDown(event, index, item);
              }}
              onMouseEnter={() => {
                if (!itemDisabled) {
                  setActiveIndex(index);
                }
              }}
            >
              {item.kind === 'select-all' ? (
                <SelectOption
                  active={itemActive}
                  badge={<Badge label={options.length} />}
                  disabled={itemDisabled}
                  isIndeterminate={isPartiallySelected}
                  label={selectAllText}
                  selected={itemSelected}
                  selection={'multiple'}
                />
              ) : templateOption ? (
                <div
                  className={cn(s.container, {
                    [s.active]: itemActive,
                    [s.disabled]: itemDisabled,
                    [s.selected]: itemSelected,
                  })}
                >
                  <div className={s.content}>{templateOption(item.item)}</div>
                </div>
              ) : (
                <SelectOption
                  active={itemActive}
                  disabled={itemDisabled}
                  label={String(item.item[optionValue])}
                  selected={itemSelected}
                  selection={'multiple'}
                />
              )}
            </div>

            {item.kind === 'select-all' ? <Divider /> : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
