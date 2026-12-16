import React from 'react';

import { Badge } from '../../../status/badge';
import { Divider } from '../../../layout/divider';
import { SelectOption } from '../../../navigation/select-option';
import { Floating } from '../../../../systems/floating';

import { Empty } from '../empty';

import cn from 'classnames';
import s from './option-list.module.css';

import type { TFloatingListElementProps, TFloatingListValue } from '../../../../systems/floating';
import type { IMultiSelectOptionRenderMeta } from '../multi-select.props.tsx';

const SELECT_ALL_VALUE = '__tiyn_multi_select_all__';

type TSelectAllItem = {
  kind: 'select-all';
};

type TOptionItem<TOption extends Record<string, any>> = {
  item: TOption;
  kind: 'option';
};

type TListItem<TOption extends Record<string, any>> = TOptionItem<TOption> | TSelectAllItem;

interface IRenderSurfaceOptions {
  children: React.ReactNode;
  listProps: TFloatingListElementProps;
  surfaceProps: TFloatingListElementProps;
}

interface IProps<TOption extends Record<string, any>, K extends keyof TOption> {
  disabled?: boolean;
  isAllSelected: boolean;
  isPartiallySelected: boolean;
  optionKey: K;
  optionValue: K;
  options: readonly TOption[];
  selectAllEnabled: boolean;
  selectAllText: string;
  selectedValues: readonly TOption[K][];
  surfaceProps: TFloatingListElementProps;
  templateOption?(option: TOption): React.ReactNode;
  renderOption?(option: TOption, meta: IMultiSelectOptionRenderMeta): React.ReactNode;
  onSelect(optionValue: TOption[K]): void;
  onSelectAll(): void;
  renderSurface(options: IRenderSurfaceOptions): React.ReactElement;
}

const createListItems = <TOption extends Record<string, any>>(
  options: readonly TOption[],
  selectAllEnabled: boolean,
): readonly TListItem<TOption>[] => {
  const items: TListItem<TOption>[] = [];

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

const getListItemValue = <TOption extends Record<string, any>, K extends keyof TOption>(
  item: TListItem<TOption>,
  optionKey: K,
): TFloatingListValue => {
  if (item.kind === 'select-all') {
    return SELECT_ALL_VALUE;
  }

  return item.item[optionKey] as TFloatingListValue;
};

const getSelectedListValues = <TValue,>(
  selectedValues: readonly TValue[],
  isAllSelected: boolean,
): readonly TFloatingListValue[] => {
  if (!isAllSelected) {
    return selectedValues as readonly TFloatingListValue[];
  }

  return [SELECT_ALL_VALUE, ...(selectedValues as readonly TFloatingListValue[])];
};

const isListItemDisabled = <TOption extends Record<string, any>>(
  item: TListItem<TOption>,
  disabled: boolean | undefined,
  options: readonly TOption[],
): boolean => {
  if (disabled === true) {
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

export const OptionList = <TOption extends Record<string, any>, K extends keyof TOption>({
  disabled,
  isAllSelected,
  isPartiallySelected,
  optionKey,
  optionValue,
  options,
  selectAllEnabled,
  selectAllText,
  selectedValues,
  surfaceProps,
  templateOption,
  renderOption,
  onSelect,
  onSelectAll,
  renderSurface,
}: IProps<TOption, K>): React.ReactElement => {
  const items = React.useMemo(() => createListItems(options, selectAllEnabled), [options, selectAllEnabled]);
  const selectedListValues = React.useMemo(
    () => getSelectedListValues(selectedValues, isAllSelected),
    [isAllSelected, selectedValues],
  );

  if (options.length === 0) {
    return renderSurface({
      children: <Empty title={'Нет данных'} />,
      listProps: {},
      surfaceProps,
    });
  }

  return (
    <Floating.List
      closeOnSelect={false}
      disabled={disabled}
      getItemDisabled={(item) => isListItemDisabled(item, disabled, options)}
      getItemValue={(item) => getListItemValue(item, optionKey)}
      items={items}
      selectionMode={'multiple'}
      value={selectedListValues}
      onItemSelect={({ item }) => {
        if (item.kind === 'select-all') {
          onSelectAll();
          return;
        }

        onSelect(item.item[optionKey]);
      }}
    >
      {(listState) => {
        const listProps = listState.getInnerProps();
        const listNode = (
          <div {...listProps} className={listProps.className}>
            {listState.items.map((itemState) => {
              const itemProps = itemState.getItemProps({
                className: s.option,
                style: itemState.style,
              });
              const isSelected =
                itemState.item.kind === 'select-all' ? isAllSelected || isPartiallySelected : itemState.isSelected;

              return (
                <React.Fragment key={String(itemState.index)}>
                  <div {...itemProps}>
                    {itemState.item.kind === 'select-all' ? (
                      <SelectOption
                        active={itemState.isActive}
                        badge={<Badge label={options.length} />}
                        checkboxDataQa={'multi-select.option-checkbox'}
                        disabled={disabled}
                        isIndeterminate={isPartiallySelected}
                        label={<span data-qa={'multi-select.option-text'}>{selectAllText}</span>}
                        selected={isSelected}
                        selection={'multiple'}
                        data-qa={'multi-select.option'}
                      />
                    ) : renderOption ? (
                      renderOption(itemState.item.item, {
                        index: itemState.index - (selectAllEnabled ? 1 : 0),
                        isActive: itemState.isActive,
                        isDisabled: itemState.isDisabled,
                        isSelected: itemState.isSelected,
                      })
                    ) : templateOption ? (
                      <div
                        className={cn(s.container, {
                          [s.active]: itemState.isActive,
                          [s.selected]: itemState.isSelected,
                        })}
                      >
                        <div className={s.content}>{templateOption(itemState.item.item)}</div>
                      </div>
                    ) : (
                      <SelectOption
                        active={itemState.isActive}
                        checkboxDataQa={'multi-select.option-checkbox'}
                        disabled={disabled || itemState.item.item.disabled}
                        label={<span data-qa={'multi-select.option-text'}>{itemState.item.item[optionValue]}</span>}
                        selected={isSelected}
                        selection={'multiple'}
                        data-qa={'multi-select.option'}
                      />
                    )}
                  </div>

                  {itemState.item.kind === 'select-all' ? <Divider /> : null}
                </React.Fragment>
              );
            })}
          </div>
        );

        return renderSurface({
          children: listNode,
          listProps: listState.getListProps(),
          surfaceProps,
        });
      }}
    </Floating.List>
  );
};
