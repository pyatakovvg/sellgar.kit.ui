import React from 'react';

import type { MultiSelectProps } from './multi-select.props.tsx';

type TUseMultiSelectProps<TOption extends Record<string, any>, K extends keyof TOption> = Pick<
  MultiSelectProps<TOption, K>,
  'defaultValue' | 'onChange' | 'optionKey' | 'options' | 'value'
>;

const areValuesEqual = <TValue,>(leftValues: readonly TValue[], rightValues: readonly TValue[]): boolean => {
  if (leftValues.length !== rightValues.length) {
    return false;
  }

  for (let index = 0; index < leftValues.length; index++) {
    if (!Object.is(leftValues[index], rightValues[index])) {
      return false;
    }
  }

  return true;
};

export const useMultiSelect = <TOption extends Record<string, any>, K extends keyof TOption>({
  defaultValue,
  value,
  optionKey,
  options,
  onChange,
}: TUseMultiSelectProps<TOption, K>) => {
  const [open, setOpen] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const [uncontrolledValues, setUncontrolledValues] = React.useState<readonly TOption[K][]>(defaultValue ?? []);
  const isControlled = value !== void 0;
  const selectedValues = value ?? uncontrolledValues;

  const optionByValue = React.useMemo(() => {
    const nextOptionByValue = new Map<TOption[K], TOption>();

    for (const option of options) {
      nextOptionByValue.set(option[optionKey], option);
    }

    return nextOptionByValue;
  }, [optionKey, options]);

  const selectedValueSet = React.useMemo(() => {
    return new Set(selectedValues);
  }, [selectedValues]);

  const selectableValues = React.useMemo(() => {
    const nextSelectableValues: TOption[K][] = [];

    for (const option of options) {
      if (option.disabled === true) {
        continue;
      }

      nextSelectableValues.push(option[optionKey]);
    }

    return nextSelectableValues;
  }, [optionKey, options]);

  const selectedOptions = React.useMemo(() => {
    const nextSelectedOptions: TOption[] = [];

    for (const option of options) {
      if (selectedValueSet.has(option[optionKey])) {
        nextSelectedOptions.push(option);
      }
    }

    return nextSelectedOptions;
  }, [optionKey, options, selectedValueSet]);

  const selectedSelectableCount = React.useMemo(() => {
    let count = 0;

    for (const selectableValue of selectableValues) {
      if (selectedValueSet.has(selectableValue)) {
        count++;
      }
    }

    return count;
  }, [selectableValues, selectedValueSet]);

  const isAllSelected = React.useMemo(() => {
    return selectableValues.length > 0 && selectedSelectableCount === selectableValues.length;
  }, [selectableValues.length, selectedSelectableCount]);

  const isPartiallySelected = selectedSelectableCount > 0 && !isAllSelected;

  const commitValues = React.useCallback(
    (nextValues: readonly TOption[K][]): void => {
      const nextSelectedValues = [...nextValues];

      if (!isControlled) {
        setUncontrolledValues((previousValues) => {
          if (areValuesEqual(previousValues, nextSelectedValues)) {
            return previousValues;
          }

          return nextSelectedValues;
        });
      }

      if (!areValuesEqual(selectedValues, nextSelectedValues)) {
        onChange?.(nextSelectedValues);
      }
    },
    [isControlled, onChange, selectedValues],
  );

  const handleSelect = React.useCallback(
    (optionValue: TOption[K]) => {
      const option = optionByValue.get(optionValue);

      if (option === void 0 || option.disabled === true) {
        return;
      }

      const nextValues: TOption[K][] = [];
      let hasSelectedValue = false;

      for (const selectedValue of selectedValues) {
        if (Object.is(selectedValue, optionValue)) {
          hasSelectedValue = true;
          continue;
        }

        nextValues.push(selectedValue);
      }

      if (!hasSelectedValue) {
        nextValues.push(optionValue);
      }

      commitValues(nextValues);
    },
    [commitValues, optionByValue, selectedValues],
  );

  const handleSelectAll = React.useCallback(() => {
    if (isAllSelected) {
      commitValues([]);
      return;
    }

    commitValues(selectableValues);
  }, [commitValues, isAllSelected, selectableValues]);

  const handleClear = React.useCallback((): void => {
    commitValues([]);
  }, [commitValues]);

  const handleRemoveValue = React.useCallback(
    (valueToRemove: TOption[K]): void => {
      const nextValues: TOption[K][] = [];

      for (const selectedValue of selectedValues) {
        if (!Object.is(selectedValue, valueToRemove)) {
          nextValues.push(selectedValue);
        }
      }

      commitValues(nextValues);
    },
    [commitValues, selectedValues],
  );

  return {
    handleClear,
    handleRemoveValue,
    handleSelect,
    handleSelectAll,
    isAllSelected,
    isFocused,
    isPartiallySelected,
    open,
    selectedOptions,
    selectedValues,
    setIsFocused,
    setOpen,
  };
};
