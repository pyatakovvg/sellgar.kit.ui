import {
  formatDate,
  fromCalendarDay,
  getDayEnd,
  getDayStart,
  getDayTime,
  parseDateValue,
  parseDisplayDate,
  parseDisplayTime,
  toCalendarDay,
} from '../../../systems/date-time';

import type { ICalendarDate, TCalendarDay } from '../../../systems/date-time';
import { getCalendarBounds } from '../calendar-2/calendar-2.bounds.ts';

import type { IDateRange } from '../calendar-2';
import type { ICalendar2BoundsInput } from '../calendar-2/calendar-2.bounds.ts';

export type TTextTime = 'none' | 'minutes' | 'seconds';

export interface ITextOptions {
  timeMode: TTextTime;
  format: string;
  timeZone?: string;
  isDayDisabled(day: TCalendarDay): boolean;
}

const DATE_MASK = '__.__.____';
const DATE_PATTERN = 'DD.MM.YYYY';
const DATE_PLACEHOLDER = 'дд.мм.гггг';
const RANGE_SEPARATOR = ' – ';

const TIME_MASKS: Record<TTextTime, string> = { none: '', minutes: ' __:__', seconds: ' __:__:__' };
const TIME_PATTERNS: Record<TTextTime, string> = { none: '', minutes: ' HH:mm', seconds: ' HH:mm:ss' };
const TIME_PLACEHOLDERS: Record<TTextTime, string> = { none: '', minutes: ' чч:мм', seconds: ' чч:мм:сс' };

export const isMaskComplete = (text: string, mask: string): boolean => {
  return text.length === mask.length && !text.includes('_');
};

export const isMaskEmpty = (text: string): boolean => !/\d/.test(text);

export const getMask = (isRange: boolean, timeMode: TTextTime): string => {
  return isRange ? `${DATE_MASK}${RANGE_SEPARATOR}${DATE_MASK}` : `${DATE_MASK}${TIME_MASKS[timeMode]}`;
};

export const getPlaceholder = (isRange: boolean, timeMode: TTextTime): string => {
  return isRange
    ? `${DATE_PLACEHOLDER}${RANGE_SEPARATOR}${DATE_PLACEHOLDER}`
    : `${DATE_PLACEHOLDER}${TIME_PLACEHOLDERS[timeMode]}`;
};

const formatPart = (value: string | undefined, pattern: string, timeZone?: string): string => {
  const date = parseDateValue(value, timeZone);

  return date ? formatDate(date, pattern, timeZone) : '';
};

export const formatSingleText = (value: string | undefined, timeMode: TTextTime, timeZone?: string): string => {
  return formatPart(value, `${DATE_PATTERN}${TIME_PATTERNS[timeMode]}`, timeZone);
};

export const formatRangeText = (value: IDateRange | undefined, timeZone?: string): string => {
  const from = formatPart(value?.from, DATE_PATTERN, timeZone);
  const to = formatPart(value?.to, DATE_PATTERN, timeZone);

  return from && to ? `${from}${RANGE_SEPARATOR}${to}` : from;
};

const parseDay = (text: string, options: ITextOptions): ICalendarDate | null => {
  const parsed = parseDisplayDate(text);

  if (!parsed || options.isDayDisabled(toCalendarDay(parsed.year, parsed.month, parsed.day))) {
    return null;
  }

  return parsed;
};

export const parseSingleText = (text: string, options: ITextOptions): string | null => {
  const date = parseDay(text.slice(0, DATE_MASK.length), options);

  if (!date) {
    return null;
  }

  if (options.timeMode === 'none') {
    return formatDate(getDayStart(date, options.timeZone), options.format, options.timeZone);
  }

  const time = parseDisplayTime(text.slice(DATE_MASK.length + 1));

  if (!time) {
    return null;
  }

  const normalized = options.timeMode === 'seconds' ? time : { ...time, second: 0 };

  return formatDate(getDayTime(date, normalized, options.timeZone), options.format, options.timeZone);
};

export const parseRangeText = (text: string, options: ITextOptions): IDateRange | null => {
  const first = parseDay(text.slice(0, DATE_MASK.length), options);
  const second = parseDay(text.slice(DATE_MASK.length + RANGE_SEPARATOR.length), options);

  if (!first || !second) {
    return null;
  }

  const isOrdered =
    toCalendarDay(first.year, first.month, first.day) <= toCalendarDay(second.year, second.month, second.day);
  const [from, to] = isOrdered ? [first, second] : [second, first];

  return {
    from: formatDate(getDayStart(from, options.timeZone), options.format, options.timeZone),
    to: formatDate(getDayEnd(to, options.timeZone), options.format, options.timeZone),
  };
};

export const createDayChecker = (
  bounds: ICalendar2BoundsInput,
  isDateDisabled: ((date: Date) => boolean) | undefined,
  timeZone?: string,
): ((day: TCalendarDay) => boolean) => {
  const { minDay, maxDay } = getCalendarBounds(bounds, timeZone);

  return (day) => {
    if (day < minDay || day > maxDay) {
      return true;
    }

    return Boolean(isDateDisabled?.(getDayStart(fromCalendarDay(day), timeZone)));
  };
};
