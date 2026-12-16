import React from 'react';

import { Button } from '../../action/button';
import { Badge } from '../../status/badge';

export type TMultiSelectValue = number | string;

export interface IMultiSelectOption {
  disabled?: boolean;
}

export interface MultiSelectProps<
  TOption extends Record<string, any> = Record<string, any>,
  K extends keyof TOption = keyof TOption,
> {
  leadIcon?: React.ReactNode;
  tailIcon?: React.ReactNode;
  fixHeight?: boolean;
  optionKey: K;
  optionValue: K;
  options: readonly TOption[];
  badge?: React.ReactElement<React.ComponentProps<typeof Badge>, typeof Badge>;
  defaultValue?: readonly TOption[K][];
  value?: readonly TOption[K][];
  tabIndex?: number;
  disabled?: boolean;
  templateOption?(option: TOption): React.ReactNode;
  renderOption?(option: TOption, meta: IMultiSelectOptionRenderMeta): React.ReactNode;
  selectAllText?: string;
  selectAllEnabled?: boolean;

  mobileHeader?: React.ReactNode;

  onChange?: (value: TOption[K][]) => void;
  onFocus?: () => void;
  onBlur?: () => void;

  templateValue?(option: TOption): React.ReactNode;
  renderBadge?(option: TOption, onRemove: () => void): React.ReactNode;

  renderSelectedOption?(option: TOption, props: IMultiSelectSelectedOptionRenderProps): React.ReactNode;
  renderOverflow?(hiddenOptions: readonly TOption[], props: IMultiSelectOverflowRenderProps<TOption>): React.ReactNode;
}

export interface IMultiSelectInputProps<
  TOption extends Record<string, any> = Record<string, any>,
  K extends keyof TOption = keyof TOption,
> extends MultiSelectProps<TOption, K> {
  size?: 'xs' | 'md';
  target?: 'destructive';
  placeholder?: string;
  isClearable?: boolean;
  maxVisibleOptions?: number;
  maxDisplayBadges?: number;
}

export interface IMultiSelectButtonProps<
  TOption extends Record<string, any> = Record<string, any>,
  K extends keyof TOption = keyof TOption,
> extends Omit<MultiSelectProps<TOption, K>, 'fixHeight' | 'renderOverflow' | 'renderSelectedOption' | 'tailIcon'> {
  size?: React.ComponentProps<typeof Button>['size'];
  style?: React.ComponentProps<typeof Button>['style'];
  target?: React.ComponentProps<typeof Button>['target'];
  shape?: React.ComponentProps<typeof Button>['shape'];
  children?: React.ReactNode;
}

export interface IMultiSelectSelectedOptionRenderProps {
  disabled: boolean;
  removable: boolean;
  selected: true;
  onRemove(): void;
}

export interface IMultiSelectOptionRenderMeta {
  index: number;
  isActive: boolean;
  isDisabled: boolean;
  isSelected: boolean;
}

export interface IMultiSelectOverflowRenderProps<TOption extends Record<string, any>> {
  disabled: boolean;
  hiddenCount: number;
  hiddenOptions: readonly TOption[];
}
