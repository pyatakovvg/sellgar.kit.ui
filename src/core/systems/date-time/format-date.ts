import { getDateTimeParts, getTimeZoneOffsetMs } from './zoned-time.ts';

import type { IDateTimeParts } from './zoned-time.ts';

const TOKEN_PATTERN = /\[([^\]]*)]|YYYY|YY|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|SSS|SS|S|ZZ|Z|A|a|X|x/g;
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HALF_DAY_HOURS = 12;

const pad = (value: number, length: number): string => String(value).padStart(length, '0');

const formatOffset = (offsetMs: number, separator: string): string => {
  const totalMinutes = Math.round(offsetMs / MS_PER_MINUTE);
  const sign = totalMinutes < 0 ? '-' : '+';
  const absoluteMinutes = Math.abs(totalMinutes);
  const hours = pad(Math.floor(absoluteMinutes / MINUTES_PER_HOUR), 2);
  const minutes = pad(absoluteMinutes % MINUTES_PER_HOUR, 2);

  return `${sign}${hours}${separator}${minutes}`;
};

const toTwelveHour = (hour: number): number => hour % HALF_DAY_HOURS || HALF_DAY_HOURS;

const formatToken = (token: string, parts: IDateTimeParts, date: Date, offsetMs: number): string => {
  switch (token) {
    case 'YYYY':
      return pad(parts.year, 4);
    case 'YY':
      return pad(parts.year % 100, 2);
    case 'MM':
      return pad(parts.month + 1, 2);
    case 'M':
      return String(parts.month + 1);
    case 'DD':
      return pad(parts.day, 2);
    case 'D':
      return String(parts.day);
    case 'HH':
      return pad(parts.hour, 2);
    case 'H':
      return String(parts.hour);
    case 'hh':
      return pad(toTwelveHour(parts.hour), 2);
    case 'h':
      return String(toTwelveHour(parts.hour));
    case 'mm':
      return pad(parts.minute, 2);
    case 'm':
      return String(parts.minute);
    case 'ss':
      return pad(parts.second, 2);
    case 's':
      return String(parts.second);
    case 'SSS':
      return pad(parts.millisecond, 3);
    case 'SS':
      return pad(Math.floor(parts.millisecond / 10), 2);
    case 'S':
      return String(Math.floor(parts.millisecond / 100));
    case 'ZZ':
      return formatOffset(offsetMs, '');
    case 'Z':
      return formatOffset(offsetMs, ':');
    case 'A':
      return parts.hour < HALF_DAY_HOURS ? 'AM' : 'PM';
    case 'a':
      return parts.hour < HALF_DAY_HOURS ? 'am' : 'pm';
    case 'X':
      return String(Math.floor(date.getTime() / 1000));
    case 'x':
      return String(date.getTime());
    default:
      return token;
  }
};

export const formatDate = (date: Date, pattern: string, timeZone?: string): string => {
  const parts = getDateTimeParts(date, timeZone);
  const offsetMs = getTimeZoneOffsetMs(date, timeZone);

  return pattern.replace(TOKEN_PATTERN, (token: string, escaped: string | undefined) => {
    if (escaped !== undefined) {
      return escaped;
    }

    return formatToken(token, parts, date, offsetMs);
  });
};
