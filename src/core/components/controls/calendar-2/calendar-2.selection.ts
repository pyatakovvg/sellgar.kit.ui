import { getCalendarDayOf, getTimeOfDay, parseDateValue } from '../../../systems/date-time';

import type { ITimeOfDay, TCalendarDay } from '../../../systems/date-time';
import type { TCalendar2Props } from './calendar-2.types.ts';

export type TRangeEdge = 'from' | 'to' | null;

export interface IDraft {
  from: TCalendarDay | null;
  to: TCalendarDay | null;
  time: ITimeOfDay;
  edge: TRangeEdge;
}

const parseDay = (value: string | undefined, timeZone?: string): TCalendarDay | null => {
  const date = parseDateValue(value, timeZone);

  return date ? getCalendarDayOf(date, timeZone) : null;
};

export const createDraft = (props: TCalendar2Props): IDraft => {
  const timeZone = props.displayTimeZone;

  if (props.mode === 'range') {
    const range = props.value ?? props.defaultValue;

    return {
      from: parseDay(range?.from, timeZone),
      to: parseDay(range?.to, timeZone),
      time: { hour: 0, minute: 0, second: 0 },
      edge: null,
    };
  }

  const date = parseDateValue(props.value ?? props.defaultValue, timeZone);
  const time = getTimeOfDay(date ?? new Date(), timeZone);

  return {
    from: date ? getCalendarDayOf(date, timeZone) : null,
    to: null,
    time: props.secondsSelection ? time : { ...time, second: 0 },
    edge: null,
  };
};

export const getValueKey = (props: TCalendar2Props): string => {
  if (props.mode === 'range') {
    return `${props.value?.from ?? ''}|${props.value?.to ?? ''}`;
  }

  return props.value ?? '';
};

export const applyRangeDay = (draft: IDraft, day: TCalendarDay): IDraft => {
  if (draft.edge === 'from') {
    const to = draft.to !== null && day > draft.to ? null : draft.to;

    return { ...draft, from: day, to, edge: to === null ? 'to' : null };
  }

  if (draft.edge === 'to' && draft.from !== null && day >= draft.from) {
    return { ...draft, to: day, edge: null };
  }

  const isNewRange = draft.from === null || draft.to !== null || day < draft.from;

  if (isNewRange) {
    return { ...draft, from: day, to: null, edge: null };
  }

  return { ...draft, to: day, edge: null };
};

export const applyRangeField = (draft: IDraft, edge: 'from' | 'to', day: TCalendarDay): IDraft => {
  if (edge === 'from') {
    const to = draft.to !== null && day > draft.to ? null : draft.to;

    return { ...draft, from: day, to };
  }

  if (draft.from !== null && day < draft.from) {
    return { ...draft, from: day, to: draft.from };
  }

  return { ...draft, to: day };
};
