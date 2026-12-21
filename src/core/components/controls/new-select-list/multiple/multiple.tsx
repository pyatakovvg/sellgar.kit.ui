import React from 'react';

import { Typography } from '../../../content/typography';
import { Scrollbar } from '../../../layout/scrollbar';
import { ExtendedOption } from '../../../navigation/extended-option';
import { Badge } from '../../../status/badge';
import { Checkbox } from '../../checkbox';
import { selectionReducer } from './reducer/selection.reducer';
import type { SelectionAction } from './reducer/selection.reducer';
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
  const rows = options.map((option) => ({
    key: resolveKey(option),
    label: resolveValue(option),
    caption: resolveCaption?.(option),
    disabled: Boolean(isOptionDisabled?.(option)),
  }));
  const available = rows.filter((row) => !row.disabled).map((row) => row.key);
  const selectedCount = available.filter((key) => selected.has(key)).length;
  const allSelected = available.length > 0 && selectedCount === available.length;
  const partiallySelected = selectedCount > 0 && !allSelected;

  const dispatch = (action: SelectionAction<TKey>): void => {
    if (disabled || available.length === 0) return;

    onChange?.(selectionReducer(value, action));
  };

  return (
    <div {...props} role={'group'} aria-disabled={disabled} className={s.wrapper}>
      {selectAllEnabled && rows.length > 0 ? (
        <div className={s.header}>
          <Checkbox
            label={selectAllText}
            size={'sm'}
            checked={allSelected}
            isIndeterminate={partiallySelected}
            disabled={disabled || available.length === 0}
            onChange={() => dispatch({ type: 'toggle-all', keys: available })}
          />
          <Badge label={available.length} size={'sm'} disabled={disabled || available.length === 0} />
        </div>
      ) : null}
      <Scrollbar className={s.scrollbar}>
        <div className={s.content}>
          {rows.length === 0 ? (
            <Typography size={'caption-l'}>
              <p className={s.empty}>{emptyText}</p>
            </Typography>
          ) : (
            rows.map((row) => (
              <ExtendedOption
                key={`${typeof row.key}:${row.key}`}
                disabled={disabled || row.disabled}
                label={
                  <Checkbox
                    label={row.label}
                    caption={row.caption}
                    size={'sm'}
                    checked={selected.has(row.key)}
                    disabled={disabled || row.disabled}
                    onChange={(event) =>
                      dispatch({ type: 'set', keys: [row.key], checked: event.currentTarget.checked })
                    }
                  />
                }
                onClick={(event) => {
                  if (disabled || row.disabled || (event.target instanceof Element && event.target.closest('label')))
                    return;

                  dispatch({ type: 'toggle', key: row.key });
                }}
              />
            ))
          )}
        </div>
      </Scrollbar>
    </div>
  );
};
