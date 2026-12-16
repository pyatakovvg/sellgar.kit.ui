import { getCalendarDayOf, getMonthFirstDay, getMonthIndexOfDay, getToday, parseDateValue } from '../../../systems/date-time';

import type { TCalendarDay } from '../../../systems/date-time';

const DEFAULT_SPAN_MONTHS = 100 * 12;

export interface ICalendar2BoundsInput {
  minDate?: string | Date;
  maxDate?: string | Date;
  minMonth?: string | Date;
  maxMonth?: string | Date;
}

export interface ICalendar2Bounds {
  firstMonth: number;
  lastMonth: number;
  minDay: TCalendarDay;
  maxDay: TCalendarDay;
}

const parseDay = (value: string | Date | undefined, timeZone?: string): TCalendarDay | null => {
  const date = parseDateValue(value, timeZone);

  return date ? getCalendarDayOf(date, timeZone) : null;
};

export const getCalendarBounds = (input: ICalendar2BoundsInput, timeZone?: string): ICalendar2Bounds => {
  const todayMonth = getMonthIndexOfDay(getToday(timeZone));
  const minDay = parseDay(input.minDate, timeZone);
  const maxDay = parseDay(input.maxDate, timeZone);
  const minMonthDay = parseDay(input.minMonth, timeZone);
  const maxMonthDay = parseDay(input.maxMonth, timeZone);

  const firstMonth = minMonthDay !== null ? getMonthIndexOfDay(minMonthDay) : todayMonth - DEFAULT_SPAN_MONTHS;
  const lastMonth = Math.max(
    firstMonth,
    maxMonthDay !== null ? getMonthIndexOfDay(maxMonthDay) : todayMonth + DEFAULT_SPAN_MONTHS,
  );
  const firstDay = getMonthFirstDay(firstMonth);
  const lastDay = getMonthFirstDay(lastMonth + 1) - 1;

  return {
    firstMonth,
    lastMonth,
    minDay: minDay !== null ? Math.max(minDay, firstDay) : firstDay,
    maxDay: maxDay !== null ? Math.min(maxDay, lastDay) : lastDay,
  };
};
