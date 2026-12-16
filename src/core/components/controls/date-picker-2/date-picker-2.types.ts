import type React from 'react';

import type { Badge } from '../../status/badge';
import type { IDateRange } from '../calendar-2';

interface IDatePicker2BaseProps {
  tailIcon?: React.ReactNode;
  badge?: React.ReactElement<React.ComponentProps<typeof Badge>, typeof Badge>;
  size?: 'xs' | 'md';
  target?: 'destructive';
  tabIndex?: number;
  /** По умолчанию — шаблон маски, например `дд.мм.гггг`. */
  placeholder?: string;
  disabled?: boolean;
  isClearable?: boolean;
  format?: string;
  displayTimeZone?: string;
  minDate?: string | Date;
  maxDate?: string | Date;
  /** Первый месяц ленты календаря — любая дата внутри него; см. `Calendar2`. */
  minMonth?: string | Date;
  /** Последний месяц ленты календаря — любая дата внутри него; см. `Calendar2`. */
  maxMonth?: string | Date;
  /** Показывать в выпадающем календаре поля ввода. По умолчанию `false`. */
  showFields?: boolean;
  isDateDisabled?(date: Date): boolean;
  /** Вызывается при открытии календаря. */
  onFocus?: () => void;
  /** Вызывается при закрытии календаря. */
  onBlur?: () => void;
}

export interface IDatePicker2SingleProps extends IDatePicker2BaseProps {
  mode?: 'single';
  value?: string;
  timeSelection?: boolean;
  /** Выбор секунд вместе с `timeSelection`. По умолчанию `false`. */
  secondsSelection?: boolean;
  onChange?: (value?: string) => void;
}

export interface IDatePicker2RangeProps extends IDatePicker2BaseProps {
  mode: 'range';
  value?: IDateRange;
  timeSelection?: never;
  secondsSelection?: never;
  onChange?: (value?: IDateRange) => void;
}

export type TDatePicker2Props = IDatePicker2SingleProps | IDatePicker2RangeProps;
