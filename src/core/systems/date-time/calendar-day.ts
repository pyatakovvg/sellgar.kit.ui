export type TCalendarDay = number;

export interface ICalendarDate {
  year: number;
  month: number;
  day: number;
}

export const MS_PER_DAY = 86_400_000;
export const DAYS_PER_WEEK = 7;
export const MONTHS_PER_YEAR = 12;

const EPOCH_WEEKDAY_INDEX = 3;

export const toCalendarDay = (year: number, month: number, day: number): TCalendarDay => {
  return Math.floor(Date.UTC(year, month, day) / MS_PER_DAY);
};

export const fromCalendarDay = (calendarDay: TCalendarDay): ICalendarDate => {
  const date = new Date(calendarDay * MS_PER_DAY);

  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
  };
};

export const getWeekdayIndex = (calendarDay: TCalendarDay): number => {
  const index = (calendarDay + EPOCH_WEEKDAY_INDEX) % DAYS_PER_WEEK;

  return index < 0 ? index + DAYS_PER_WEEK : index;
};

export const getDaysInMonth = (year: number, month: number): number => {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
};

export const toMonthIndex = (year: number, month: number): number => year * MONTHS_PER_YEAR + month;

export const getMonthIndexOfDay = (calendarDay: TCalendarDay): number => {
  const date = fromCalendarDay(calendarDay);

  return toMonthIndex(date.year, date.month);
};

export const getMonthYear = (monthIndex: number): number => Math.floor(monthIndex / MONTHS_PER_YEAR);

export const getMonthOfYear = (monthIndex: number): number => {
  const month = monthIndex % MONTHS_PER_YEAR;

  return month < 0 ? month + MONTHS_PER_YEAR : month;
};

export const getMonthFirstDay = (monthIndex: number): TCalendarDay => {
  return toCalendarDay(getMonthYear(monthIndex), getMonthOfYear(monthIndex), 1);
};

export const getMonthDaysCount = (monthIndex: number): number => {
  return getDaysInMonth(getMonthYear(monthIndex), getMonthOfYear(monthIndex));
};

export const getMonthWeeksCount = (monthIndex: number): number => {
  const leadingDays = getWeekdayIndex(getMonthFirstDay(monthIndex));

  return Math.ceil((leadingDays + getMonthDaysCount(monthIndex)) / DAYS_PER_WEEK);
};

export const addMonthsToDay = (calendarDay: TCalendarDay, amount: number): TCalendarDay => {
  const date = fromCalendarDay(calendarDay);
  const monthIndex = toMonthIndex(date.year, date.month) + amount;
  const day = Math.min(date.day, getMonthDaysCount(monthIndex));

  return getMonthFirstDay(monthIndex) + day - 1;
};
