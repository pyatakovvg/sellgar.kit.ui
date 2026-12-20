import React from 'react';

import { Checkbox } from '../../checkbox';
import { Scrollbar } from '../../../layout/scrollbar';
import { ExtendedOption } from '../../../navigation/extended-option';
import { Typography } from '../../../content/typography';

import s from './default.module.css';

interface IProps<TOption, TKey extends string | number> extends Omit<
  React.ComponentProps<'div'>,
  'children' | 'className' | 'style' | 'defaultValue' | 'onChange' | 'role' | 'dangerouslySetInnerHTML'
> {
  options: readonly TOption[];
  resolveKey(option: TOption): TKey;
  resolveValue(option: TOption): string;
  resolveCaption?(option: TOption): string | undefined;
  isOptionDisabled?(option: TOption): boolean;
  value?: readonly NoInfer<TKey>[];
  onChange?(value: TKey[]): void;
  disabled?: boolean;
  emptyText?: string;
  selectAllEnabled?: boolean;
  selectAllText?: string;
}

export const MultipleSelectList = <TOption, TKey extends string | number>({
  options,
  resolveKey,
  resolveValue,
  resolveCaption,
  isOptionDisabled,
  value = [],
  onChange,
  disabled = false,
  emptyText = 'Нет данных',
  selectAllEnabled = true,
  selectAllText = 'Выбрать все',
  ...props
}: IProps<TOption, TKey>): React.ReactElement => {
  const selected = new Set(value);
  const available = options.filter((option) => !isOptionDisabled?.(option)).map(resolveKey);
  const selectedCount = available.filter((key) => selected.has(key)).length;
  const allSelected = available.length > 0 && selectedCount === available.length;

  const toggle = (option: TOption): void => {
    if (disabled || isOptionDisabled?.(option)) return;
    const key = resolveKey(option);
    onChange?.(selected.has(key) ? value.filter((item) => item !== key) : [...value, key]);
  };

  const toggleAll = (): void => {
    if (disabled || !available.length) return;
    const availableKeys = new Set(available);
    onChange?.(
      allSelected
        ? value.filter((key) => !availableKeys.has(key))
        : [...value, ...available.filter((key) => !selected.has(key))],
    );
  };

  return (
    <div {...props} role={'group'} aria-disabled={disabled} className={s.wrapper}>
      <Scrollbar className={s.scrollbar}>
        <div className={s.content}>
          {!options.length ? (
            <Typography size={'caption-l'}>
              <p className={s.empty}>{emptyText}</p>
            </Typography>
          ) : (
            <>
              {selectAllEnabled ? (
                <ExtendedOption
                  disabled={disabled || !available.length}
                  label={
                    <Checkbox
                      label={selectAllText}
                      size={'sm'}
                      checked={allSelected}
                      isIndeterminate={selectedCount > 0 && !allSelected}
                      disabled={disabled || !available.length}
                      onChange={toggleAll}
                    />
                  }
                  onClick={(event) => {
                    if (event.target instanceof Element && event.target.closest('label')) return;
                    toggleAll();
                  }}
                />
              ) : null}
              {options.map((option) => (
                <ExtendedOption
                  key={resolveKey(option)}
                  disabled={disabled || isOptionDisabled?.(option)}
                  label={
                    <Checkbox
                      label={resolveValue(option)}
                      caption={resolveCaption?.(option)}
                      size={'sm'}
                      checked={selected.has(resolveKey(option))}
                      disabled={disabled || isOptionDisabled?.(option)}
                      onChange={() => toggle(option)}
                    />
                  }
                  onClick={(event) => {
                    if (event.target instanceof Element && event.target.closest('label')) return;
                    toggle(option);
                  }}
                />
              ))}
            </>
          )}
        </div>
      </Scrollbar>
    </div>
  );
};
