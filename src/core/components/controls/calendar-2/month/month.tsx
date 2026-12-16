import React from 'react';

import {
  DAYS_PER_WEEK,
  getMonthDaysCount,
  getMonthFirstDay,
  getMonthOfYear,
  getMonthWeeksCount,
  getMonthYear,
  getWeekdayIndex,
} from '../../../../systems/date-time';
import { Typography } from '../../../content/typography';

import type { TCalendarDay } from '../../../../systems/date-time';

import cn from 'classnames';
import s from './default.module.css';

const MONTH_NAMES = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

interface IProps {
  monthIndex: number;
  today: TCalendarDay;
  rangeFrom: TCalendarDay | null;
  rangeTo: TCalendarDay | null;
  focusedDay: TCalendarDay;
  isDayDisabled(day: TCalendarDay): boolean;
  onDayClick(day: TCalendarDay): void;
}

const getMonthTitle = (monthIndex: number): string => {
  return `${MONTH_NAMES[getMonthOfYear(monthIndex)]} ${getMonthYear(monthIndex)}`;
};

export const Month: React.FC<IProps> = (props) => {
  const firstDay = getMonthFirstDay(props.monthIndex);
  const lastDay = firstDay + getMonthDaysCount(props.monthIndex) - 1;
  const gridStart = firstDay - getWeekdayIndex(firstDay);
  const weeksCount = getMonthWeeksCount(props.monthIndex);
  const title = getMonthTitle(props.monthIndex);
  const rangeFrom = props.rangeFrom;
  const rangeTo = props.rangeTo ?? props.rangeFrom;

  const renderDay = (day: TCalendarDay) => {
    if (day < firstDay || day > lastDay) {
      return <div key={day} role={'gridcell'} className={s.cell} />;
    }

    const isDisabled = props.isDayDisabled(day);
    const hasRange = rangeFrom !== null && rangeTo !== null;
    const isStart = hasRange && day === rangeFrom;
    const isEnd = hasRange && day === rangeTo;
    const isInside = hasRange && day > rangeFrom && day < rangeTo;
    const isSelected = isStart || isEnd;

    const className = cn(s.day, {
      [s['is-today']]: day === props.today,
      [s['is-disabled']]: isDisabled,
      [s['is-selected']]: isSelected,
      [s['is-start']]: isStart,
      [s['is-end']]: isEnd,
      [s['is-inside']]: isInside,
    });

    return (
      <div key={day} role={'gridcell'} aria-selected={isSelected || isInside} className={s.cell}>
        <Typography size={'caption-l'} weight={day === props.today ? 'extra-bold' : 'medium'}>
          <button
            type={'button'}
            className={className}
            data-day={day}
            tabIndex={day === props.focusedDay ? 0 : -1}
            disabled={isDisabled}
            aria-current={day === props.today ? 'date' : undefined}
            onClick={() => props.onDayClick(day)}
          >
            {day - firstDay + 1}
          </button>
        </Typography>
      </div>
    );
  };

  const weeks: React.ReactNode[] = [];

  for (let weekIndex = 0; weekIndex < weeksCount; weekIndex++) {
    const weekStart = gridStart + weekIndex * DAYS_PER_WEEK;
    const days: React.ReactNode[] = [];

    for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
      days.push(renderDay(weekStart + dayIndex));
    }

    weeks.push(
      <div key={weekStart} role={'row'} className={s.week}>
        {days}
      </div>,
    );
  }

  return (
    <div className={s.wrapper}>
      <div className={s.title}>
        <Typography size={'caption-l'} weight={'semi-bold'}>
          <span>{title}</span>
        </Typography>
      </div>
      <div role={'grid'} aria-label={title}>
        {weeks}
      </div>
    </div>
  );
};
