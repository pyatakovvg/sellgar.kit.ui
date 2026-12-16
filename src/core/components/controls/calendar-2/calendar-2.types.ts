export interface IDateRange {
  from?: string;
  to?: string;
}

export type TCalendar2RangeEdge = 'from' | 'to';

interface ICalendar2BaseProps {
  autoFocus?: boolean;
  format?: string;
  displayTimeZone?: string;
  minDate?: string | Date;
  maxDate?: string | Date;
  /**
   * Первый месяц ленты — любая дата внутри него. Более ранние месяцы не рендерятся, их дни недоступны.
   * По умолчанию лента не ограничена (100 лет назад); `minDate` ленту не ограничивает.
   */
  minMonth?: string | Date;
  /**
   * Последний месяц ленты — любая дата внутри него. Более поздние месяцы не рендерятся, их дни недоступны.
   * По умолчанию лента не ограничена (100 лет вперёд); `maxDate` ленту не ограничивает.
   */
  maxMonth?: string | Date;
  /** Показывать встроенные поля ввода над сеткой («Дата» или «Начало»/«Конец»). По умолчанию `false`. */
  showFields?: boolean;
  isDateDisabled?(date: Date): boolean;
  onCancel?(): void;
}

export interface ICalendar2SingleProps extends ICalendar2BaseProps {
  mode?: 'single';
  value?: string;
  defaultValue?: string;
  timeSelection?: boolean;
  /** Выбор секунд: третий барабан и секунды в поле ввода. Работает вместе с `timeSelection`. По умолчанию `false`. */
  secondsSelection?: boolean;
  activeEdge?: never;
  onActiveEdgeChange?: never;
  onChange: (value: string | undefined) => void;
}

export interface ICalendar2RangeProps extends ICalendar2BaseProps {
  mode: 'range';
  value?: IDateRange;
  defaultValue?: IDateRange;
  timeSelection?: never;
  secondsSelection?: never;
  /**
   * Край диапазона, который задаст следующий клик по дню. `null` — обычный порядок: начало, затем конец.
   * Если не передан, календарь хранит край сам (его меняют встроенные поля).
   */
  activeEdge?: TCalendar2RangeEdge | null;
  /** Вызывается, когда после клика по дню календарь переходит к другому краю. */
  onActiveEdgeChange?(edge: TCalendar2RangeEdge | null): void;
  /** Вызывается после каждого клика: сначала с одним `from`, затем с полным диапазоном. */
  onChange: (value: IDateRange) => void;
}

export type TCalendar2Props = ICalendar2SingleProps | ICalendar2RangeProps;

export const DEFAULT_CALENDAR_2_FORMAT = 'YYYY-MM-DDTHH:mm:ss.SSSZ';
