import React from 'react';

import { SelectInput } from '../../../systems/floating/internals/select-input';
import { Floating } from '../../../systems/floating';

import { OptionList } from './option-list';
import { Placeholder } from './placeholder';
import { SelectedValueList } from './selected-value-list';
import { Surface } from './surface';

import { useMultiSelect } from './use-multi-select.tsx';
import { ButtonComponent } from './button/button-component.tsx';

import type { TFloatingListElementProps } from '../../../systems/floating';
import type { IMultiSelectInputProps } from './multi-select.props.tsx';

const MultiSelectComponent = <TOption extends Record<string, any>, K extends keyof TOption>(
  props: IMultiSelectInputProps<TOption, K>,
) => {
  const {
    placeholder = 'Выберите значения',
    tabIndex,
    optionKey,
    optionValue,
    options,
    defaultValue,
    templateOption: _templateOption,
    renderOption,
    selectAllText: _selectAllText = 'Выбрать все',
    selectAllEnabled: _selectAllEnabled = true,
    maxDisplayBadges = 3,
    maxVisibleOptions = maxDisplayBadges,
    disabled = false,
    isClearable = true,
    fixHeight = false,
    renderOverflow,
    renderSelectedOption,
    renderBadge,
    templateValue,
    mobileHeader,
    onChange,
    onFocus,
    onBlur,
    value,
    ...inputProps
  } = props;

  const [initialize, setInitialize] = React.useState(false);
  const {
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
  } = useMultiSelect({
    defaultValue,
    onChange,
    optionKey,
    options,
    value,
  });

  React.useEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open, setOpen]);

  React.useEffect(() => {
    if (!initialize || disabled) {
      return void 0;
    }

    if (open) {
      onFocus?.();
      return void 0;
    }

    onBlur?.();
  }, [disabled, initialize, onBlur, onFocus, open]);

  React.useEffect(() => {
    setInitialize(true);
  }, []);

  return (
    <Floating
      disabled={disabled}
      initialFocus={-1}
      open={open}
      placement={'bottom-start'}
      presentation={'auto'}
      returnFocus={false}
      role={'listbox'}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
      }}
    >
      <Floating.Trigger>
        <SelectInput
          {...inputProps}
          aria-expanded={open}
          aria-haspopup={'listbox'}
          disabled={disabled}
          fixHeight={fixHeight}
          isClearable={selectedValues.length > 0 && isClearable}
          isFocused={isFocused || open}
          isOpen={open}
          tabIndex={tabIndex}
          onBlur={() => {
            setIsFocused(false);
          }}
          onClear={() => {
            if (disabled) {
              return void 0;
            }

            handleClear();
          }}
          onFocus={() => {
            setIsFocused(true);
          }}
        >
          {selectedValues.length > 0 ? (
            <SelectedValueList
              disabled={disabled}
              maxVisibleOptions={maxVisibleOptions}
              optionKey={optionKey}
              optionValue={optionValue}
              options={selectedOptions}
              renderOverflow={renderOverflow}
              renderSelectedOption={renderSelectedOption}
              renderBadge={renderBadge}
              templateValue={templateValue}
              onRemove={handleRemoveValue}
            />
          ) : (
            <Placeholder title={placeholder} />
          )}
        </SelectInput>
      </Floating.Trigger>

      <Floating.Content matchReferenceWidth minWidth={240}>
        {(contentState) => {
          const surfaceProps: TFloatingListElementProps = {
            ...contentState.getContentProps(),
            ref: contentState.ref as React.Ref<HTMLDivElement | null>,
            style: {
              ...contentState.floatingStyles,
              ...contentState.transitionStyles,
            },
          };

          return (
            <OptionList
              disabled={disabled}
              isAllSelected={isAllSelected}
              isPartiallySelected={isPartiallySelected}
              optionKey={optionKey}
              optionValue={optionValue}
              options={options}
              renderOption={renderOption}
              selectAllEnabled={_selectAllEnabled}
              selectAllText={_selectAllText}
              selectedValues={selectedValues}
              surfaceProps={surfaceProps}
              templateOption={_templateOption}
              onSelect={handleSelect}
              onSelectAll={handleSelectAll}
              renderSurface={({ children, listProps, surfaceProps: nextSurfaceProps }) => {
                return (
                  <Surface
                    actionLabel={'Применить'}
                    listProps={listProps}
                    placeholder={mobileHeader ?? placeholder}
                    presentation={contentState.presentation}
                    props={nextSurfaceProps}
                    onClose={() => setOpen(false)}
                  >
                    {children}
                  </Surface>
                );
              }}
            />
          );
        }}
      </Floating.Content>
    </Floating>
  );
};

type TMultiSelect = typeof MultiSelectComponent & {
  Button: typeof ButtonComponent;
};

export const MultiSelect: TMultiSelect = Object.assign(MultiSelectComponent, {
  Button: ButtonComponent,
});
