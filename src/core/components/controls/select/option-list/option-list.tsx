import React from 'react';

import { Empty } from '../empty';
import { SelectOption } from '../../../navigation/select-option';
import { Floating } from '../../../../systems/floating';

import cn from 'classnames';
import s from './option-list.module.css';

import type { TFloatingListElementProps } from '../../../../systems/floating';

interface IRenderSurfaceOptions {
  children: React.ReactNode;
  listProps: TFloatingListElementProps;
  surfaceProps: TFloatingListElementProps;
}

interface IRenderOptionMeta {
  index: number;
  isActive: boolean;
  isDisabled: boolean;
  isSelected: boolean;
}

export type TRenderOption<TOption> = (option: TOption, meta: IRenderOptionMeta) => React.ReactNode;

interface IProps<T extends Record<string, any>, K extends keyof T> {
  optionKey: K;
  optionValue: K;
  options: readonly T[];
  surfaceProps: TFloatingListElementProps;
  templateOption?(option: T): React.ReactNode;
  renderOption?: TRenderOption<T>;
  value: T[K] | undefined;
  onChange(value: string | number): void;
  renderSurface(options: IRenderSurfaceOptions): React.ReactElement;
}

export const OptionList = <T extends Record<string, any>, K extends keyof T>({
  optionKey,
  optionValue,
  options,
  surfaceProps,
  templateOption,
  renderOption,
  value,
  onChange,
  renderSurface,
}: IProps<T, K>): React.ReactElement => {
  if (options.length === 0) {
    return renderSurface({
      children: <Empty title={'Нет данных'} />,
      listProps: {},
      surfaceProps,
    });
  }

  return (
    <Floating.Select
      getItemValue={(option) => option[optionKey] as string | number}
      items={options}
      value={value as string | number | undefined}
      onChange={onChange}
    >
      {(selectState) => {
        const listProps = selectState.getInnerProps();
        const listNode = (
          <div {...listProps} className={listProps.className}>
            {selectState.items.map((itemState) => {
              const itemProps = itemState.getItemProps({
                className: s.option,
                style: itemState.style,
              });

              return (
                <div key={String(itemState.value)} {...itemProps}>
                  {renderOption ? (
                    renderOption(itemState.item, {
                      index: itemState.index,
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
                      <div className={s.content}>{templateOption(itemState.item)}</div>
                    </div>
                  ) : (
                    <SelectOption
                      active={itemState.isActive}
                      disabled={itemState.isDisabled}
                      label={String(itemState.item[optionValue])}
                      selected={itemState.isSelected}
                    />
                  )}
                </div>
              );
            })}
          </div>
        );

        return renderSurface({
          children: listNode,
          listProps: selectState.getListProps(),
          surfaceProps,
        });
      }}
    </Floating.Select>
  );
};
