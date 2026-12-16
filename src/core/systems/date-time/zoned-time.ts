import { toCalendarDay } from './calendar-day.ts';

import type { ICalendarDate, TCalendarDay } from './calendar-day.ts';

export interface IDateTimeParts extends ICalendarDate {
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
}

export interface ITimeOfDay {
  hour: number;
  minute: number;
  second: number;
}

type TDateTimeTail = Omit<IDateTimeParts, keyof ICalendarDate>;

const MS_PER_SECOND = 1000;
const HOURS_PER_DAY = 24;

const START_OF_DAY: TDateTimeTail = { hour: 0, minute: 0, second: 0, millisecond: 0 };
const END_OF_DAY: TDateTimeTail = { hour: 23, minute: 59, second: 59, millisecond: 999 };

const formatters = new Map<string, Intl.DateTimeFormat>();

const getFormatter = (timeZone: string): Intl.DateTimeFormat => {
  const cached = formatters.get(timeZone);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  });

  formatters.set(timeZone, formatter);

  return formatter;
};

const getMilliseconds = (date: Date): number => {
  const remainder = date.getTime() % MS_PER_SECOND;

  return remainder < 0 ? remainder + MS_PER_SECOND : remainder;
};

export const getDateTimeParts = (date: Date, timeZone?: string): IDateTimeParts => {
  if (!timeZone) {
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
      millisecond: date.getMilliseconds(),
    };
  }

  const result: IDateTimeParts = {
    year: 0,
    month: 0,
    day: 0,
    hour: 0,
    minute: 0,
    second: 0,
    millisecond: getMilliseconds(date),
  };

  for (const part of getFormatter(timeZone).formatToParts(date)) {
    const value = Number(part.value);

    if (part.type === 'year') result.year = value;
    else if (part.type === 'month') result.month = value - 1;
    else if (part.type === 'day') result.day = value;
    else if (part.type === 'hour') result.hour = value % HOURS_PER_DAY;
    else if (part.type === 'minute') result.minute = value;
    else if (part.type === 'second') result.second = value;
  }

  return result;
};

const toUtcTime = (parts: IDateTimeParts): number => {
  return Date.UTC(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second, parts.millisecond);
};

export const getTimeZoneOffsetMs = (date: Date, timeZone?: string): number => {
  if (!timeZone) {
    return -date.getTimezoneOffset() * 60 * MS_PER_SECOND;
  }

  return toUtcTime(getDateTimeParts(date, timeZone)) - date.getTime();
};

const isSameLocalTime = (date: Date, parts: IDateTimeParts, timeZone: string): boolean => {
  const actual = getDateTimeParts(date, timeZone);

  return actual.day === parts.day && actual.hour === parts.hour && actual.minute === parts.minute;
};

export const createZonedDate = (parts: IDateTimeParts, timeZone?: string): Date => {
  if (!timeZone) {
    return new Date(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second, parts.millisecond);
  }

  const utcTime = toUtcTime(parts);
  const firstOffset = getTimeZoneOffsetMs(new Date(utcTime), timeZone);
  const firstGuess = utcTime - firstOffset;
  const secondOffset = getTimeZoneOffsetMs(new Date(firstGuess), timeZone);

  if (secondOffset === firstOffset) {
    return new Date(firstGuess);
  }

  const secondGuess = utcTime - secondOffset;
  const isFirstGuessExact = isSameLocalTime(new Date(firstGuess), parts, timeZone);
  const isSecondGuessExact = isSameLocalTime(new Date(secondGuess), parts, timeZone);

  if (isFirstGuessExact && isSecondGuessExact) {
    return new Date(Math.min(firstGuess, secondGuess));
  }

  if (isFirstGuessExact || isSecondGuessExact) {
    return new Date(isFirstGuessExact ? firstGuess : secondGuess);
  }

  return new Date(utcTime - Math.min(firstOffset, secondOffset));
};

export const getCalendarDayOf = (date: Date, timeZone?: string): TCalendarDay => {
  const parts = getDateTimeParts(date, timeZone);

  return toCalendarDay(parts.year, parts.month, parts.day);
};

export const getTimeOfDay = (date: Date, timeZone?: string): ITimeOfDay => {
  const parts = getDateTimeParts(date, timeZone);

  return { hour: parts.hour, minute: parts.minute, second: parts.second };
};

export const getToday = (timeZone?: string): TCalendarDay => getCalendarDayOf(new Date(), timeZone);

const createDayDate = (date: ICalendarDate, tail: TDateTimeTail, timeZone?: string): Date => {
  return createZonedDate(
    {
      year: date.year,
      month: date.month,
      day: date.day,
      hour: tail.hour,
      minute: tail.minute,
      second: tail.second,
      millisecond: tail.millisecond,
    },
    timeZone,
  );
};

export const getDayStart = (date: ICalendarDate, timeZone?: string): Date => {
  return createDayDate(date, START_OF_DAY, timeZone);
};

export const getDayEnd = (date: ICalendarDate, timeZone?: string): Date => {
  return createDayDate(date, END_OF_DAY, timeZone);
};

export const getDayTime = (date: ICalendarDate, time: ITimeOfDay, timeZone?: string): Date => {
  return createDayDate(date, { hour: time.hour, minute: time.minute, second: time.second, millisecond: 0 }, timeZone);
};
