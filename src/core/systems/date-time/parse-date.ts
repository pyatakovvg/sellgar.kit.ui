import { createZonedDate } from './zoned-time.ts';

import type { ITimeOfDay } from './zoned-time.ts';

const ISO_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d+))?)?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/i;
const DISPLAY_DATE_PATTERN = /^(\d{2})\.(\d{2})\.(\d{4})$/;
const DISPLAY_TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;
const MAX_HOUR = 23;
const MAX_MINUTE = 59;
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;

const parseOffsetMinutes = (offset: string): number => {
  if (offset.toUpperCase() === 'Z') {
    return 0;
  }

  const sign = offset.startsWith('-') ? -1 : 1;
  const digits = offset.slice(1).replace(':', '');
  const hours = Number(digits.slice(0, 2));
  const minutes = Number(digits.slice(2) || '0');

  return sign * (hours * MINUTES_PER_HOUR + minutes);
};

const isValidDate = (date: Date): boolean => !Number.isNaN(date.getTime());

export const parseDateValue = (value: string | Date | null | undefined, timeZone?: string): Date | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (value instanceof Date) {
    return isValidDate(value) ? new Date(value.getTime()) : null;
  }

  const match = value.trim().match(ISO_PATTERN);

  if (!match) {
    const fallback = new Date(value);

    return isValidDate(fallback) ? fallback : null;
  }

  const parts = {
    year: Number(match[1]),
    month: Number(match[2]) - 1,
    day: Number(match[3]),
    hour: Number(match[4] ?? 0),
    minute: Number(match[5] ?? 0),
    second: Number(match[6] ?? 0),
    millisecond: Number((match[7] ?? '0').slice(0, 3).padEnd(3, '0')),
  };

  if (match[8] === undefined) {
    const zoned = createZonedDate(parts, timeZone);

    return isValidDate(zoned) ? zoned : null;
  }

  const utcTime = Date.UTC(
    parts.year,
    parts.month,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    parts.millisecond,
  );
  const result = new Date(utcTime - parseOffsetMinutes(match[8]) * MS_PER_MINUTE);

  return isValidDate(result) ? result : null;
};

export interface IParsedDisplayDate {
  year: number;
  month: number;
  day: number;
}

export const parseDisplayDate = (value: string): IParsedDisplayDate | null => {
  const match = value.match(DISPLAY_DATE_PATTERN);

  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  const check = new Date(Date.UTC(year, month, day));

  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) {
    return null;
  }

  return { year, month, day };
};

export const parseDisplayTime = (value: string): ITimeOfDay | null => {
  const match = value.match(DISPLAY_TIME_PATTERN);

  if (!match) {
    return null;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] ?? '0');

  if (hour > MAX_HOUR || minute > MAX_MINUTE || second > MAX_MINUTE) {
    return null;
  }

  return { hour, minute, second };
};
