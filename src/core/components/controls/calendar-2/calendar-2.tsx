import React from 'react';

import {
  DAYS_PER_WEEK,
  addMonthsToDay,
  formatDate,
  fromCalendarDay,
  getDayEnd,
  getDayStart,
  getDayTime,
  getMonthFirstDay,
  getMonthIndexOfDay,
  getToday,
  getWeekdayIndex,
} from '../../../systems/date-time';
import { Typography } from '../../content/typography';
import { DateField } from './date-field';
import { Footer } from './footer';
import { Month } from './month';
import { MonthList } from './month-list';
import { TimeWheel } from './time-wheel';

import type { ITimeOfDay, TCalendarDay } from '../../../systems/date-time';
import type { TDateFieldTime } from './date-field';
import type { IMonthListHandle } from './month-list';

import { getCalendarBounds } from './calendar-2.bounds.ts';
import { applyRangeDay, applyRangeField, createDraft, getValueKey } from './calendar-2.selection.ts';
import { DEFAULT_CALENDAR_2_FORMAT } from './calendar-2.types.ts';

import type { IDraft } from './calendar-2.selection.ts';
import type { TCalendar2Props } from './calendar-2.types.ts';

import s from './default.module.css';

const WEEKDAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const HOURS_COUNT = 24;
const MINUTES_COUNT = 60;
const SECONDS_COUNT = 60;

const clampDay = (day: TCalendarDay, minDay: TCalendarDay, maxDay: TCalendarDay): TCalendarDay => {
  return Math.min(Math.max(day, minDay), maxDay);
};

const getWeekOfMonth = (day: TCalendarDay): number => {
  const firstDay = getMonthFirstDay(getMonthIndexOfDay(day));

  return Math.floor((day - firstDay + getWeekdayIndex(firstDay)) / DAYS_PER_WEEK);
};

const getChangedDay = (previous: IDraft | null, next: IDraft): TCalendarDay | null => {
  if (next.from !== null && next.from !== previous?.from) {
    return next.from;
  }

  if (next.to !== null && next.to !== previous?.to) {
    return next.to;
  }

  return null;
};

const getFieldTimeMode = (isTimeSelection: boolean, isSecondsSelection: boolean): TDateFieldTime => {
  if (!isTimeSelection) {
    return 'none';
  }

  return isSecondsSelection ? 'seconds' : 'minutes';
};

const getKeyboardTarget = (event: React.KeyboardEvent, day: TCalendarDay): TCalendarDay | null => {
  switch (event.key) {
    case 'ArrowLeft':
      return day - 1;
    case 'ArrowRight':
      return day + 1;
    case 'ArrowUp':
      return day - DAYS_PER_WEEK;
    case 'ArrowDown':
      return day + DAYS_PER_WEEK;
    case 'Home':
      return day - getWeekdayIndex(day);
    case 'End':
      return day + DAYS_PER_WEEK - 1 - getWeekdayIndex(day);
    case 'PageUp':
      return addMonthsToDay(day, event.shiftKey ? -12 : -1);
    case 'PageDown':
      return addMonthsToDay(day, event.shiftKey ? 12 : 1);
    default:
      return null;
  }
};

export const Calendar2: React.FC<TCalendar2Props> = (props) => {
  const timeZone = props.displayTimeZone;
  const format = props.format ?? DEFAULT_CALENDAR_2_FORMAT;
  const isRange = props.mode === 'range';
  const isTimeSelection = props.mode !== 'range' && Boolean(props.timeSelection);
  const isSecondsSelection = props.mode !== 'range' && Boolean(props.timeSelection && props.secondsSelection);
  const showFields = props.showFields ?? false;
  const valueKey = getValueKey(props);

  const listRef = React.useRef<IMonthListHandle | null>(null);
  const shouldFocusRef = React.useRef(Boolean(props.autoFocus));
  const propsRef = React.useRef(props);
  const draftRef = React.useRef<IDraft | null>(null);

  propsRef.current = props;

  const today = React.useMemo(() => getToday(timeZone), [timeZone]);
  const { firstMonth, lastMonth, minDay, maxDay } = React.useMemo(
    () =>
      getCalendarBounds(
        { minDate: props.minDate, maxDate: props.maxDate, minMonth: props.minMonth, maxMonth: props.maxMonth },
        timeZone,
      ),
    [props.minDate, props.maxDate, props.minMonth, props.maxMonth, timeZone],
  );

  const [draft, setDraft] = React.useState<IDraft>(() => createDraft(props));
  const [focusedDay, setFocusedDay] = React.useState<TCalendarDay>(() => {
    return clampDay(draft.from ?? draft.to ?? today, minDay, maxDay);
  });
  const [hoveredDay, setHoveredDay] = React.useState<TCalendarDay | null>(null);
  const [visibleVersion, setVisibleVersion] = React.useState(0);

  draftRef.current = draft;

  const initialMonthRef = React.useRef(getMonthIndexOfDay(focusedDay));

  const isDateDisabled = props.isDateDisabled;
  const disabledCache = React.useMemo(() => new Map<TCalendarDay, boolean>(), [isDateDisabled, timeZone]);

  const isDayDisabled = React.useCallback(
    (day: TCalendarDay): boolean => {
      if (day < minDay || day > maxDay) {
        return true;
      }

      if (!isDateDisabled) {
        return false;
      }

      const cached = disabledCache.get(day);

      if (cached !== undefined) {
        return cached;
      }

      const isDisabled = isDateDisabled(getDayStart(fromCalendarDay(day), timeZone));

      disabledCache.set(day, isDisabled);

      return isDisabled;
    },
    [disabledCache, isDateDisabled, maxDay, minDay, timeZone],
  );

  const isFirstSyncRef = React.useRef(true);

  React.useEffect(() => {
    if (isFirstSyncRef.current) {
      isFirstSyncRef.current = false;
      return void 0;
    }

    const previous = draftRef.current;
    const next = { ...createDraft(propsRef.current), edge: previous?.edge ?? null };
    const changedDay = getChangedDay(previous, next);

    setDraft(next);

    if (changedDay !== null) {
      setFocusedDay(changedDay);
      listRef.current?.scrollToMonth(getMonthIndexOfDay(changedDay));
    }
  }, [valueKey, timeZone]);

  React.useEffect(() => {
    if (!shouldFocusRef.current) {
      return void 0;
    }

    const container = listRef.current?.getContainer();
    const button = container?.querySelector<HTMLButtonElement>(`[data-day="${focusedDay}"]`);

    if (button) {
      button.focus({ preventScroll: true });
      shouldFocusRef.current = false;
    }
  }, [focusedDay, visibleVersion]);

  const handleVisibleChange = React.useCallback(() => setVisibleVersion((version) => version + 1), []);

  const emitDay = (day: TCalendarDay, time: ITimeOfDay) => {
    if (props.mode === 'range') {
      return void 0;
    }

    const date = fromCalendarDay(day);
    const result = isTimeSelection ? getDayTime(date, time, timeZone) : getDayStart(date, timeZone);

    props.onChange(formatDate(result, format, timeZone));
  };

  const emitRange = (from: TCalendarDay | null, to: TCalendarDay | null) => {
    if (props.mode !== 'range') {
      return void 0;
    }

    props.onChange({
      from: from === null ? undefined : formatDate(getDayStart(fromCalendarDay(from), timeZone), format, timeZone),
      to: to === null ? undefined : formatDate(getDayEnd(fromCalendarDay(to), timeZone), format, timeZone),
    });
  };

  const isEdgeControlled = props.mode === 'range' && props.activeEdge !== undefined;
  const activeEdge = props.mode === 'range' && props.activeEdge !== undefined ? props.activeEdge : draft.edge;

  const commitDraft = (next: IDraft) => {
    setDraft(next);

    if (isRange) {
      if (next.edge !== activeEdge && props.mode === 'range') {
        props.onActiveEdgeChange?.(next.edge);
      }

      if (next.from !== draft.from || next.to !== draft.to) {
        emitRange(next.from, next.to);
      }

      return void 0;
    }

    if (!isTimeSelection && next.from !== null) {
      emitDay(next.from, next.time);
    }
  };

  const handleDayClick = (day: TCalendarDay) => {
    if (isDayDisabled(day)) {
      return void 0;
    }

    setFocusedDay(day);
    commitDraft(isRange ? applyRangeDay({ ...draft, edge: activeEdge }, day) : { ...draft, from: day });
  };

  const handleFieldCommit = (edge: 'from' | 'to', day: TCalendarDay, time?: ITimeOfDay) => {
    setFocusedDay(day);
    listRef.current?.scrollToMonth(getMonthIndexOfDay(day), 'smooth');

    if (isRange) {
      commitDraft(applyRangeField({ ...draft, edge: activeEdge }, edge, day));
      return void 0;
    }

    commitDraft({ ...draft, from: day, time: time ?? draft.time });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!(event.target instanceof HTMLElement) || event.target.dataset.day === undefined) {
      return void 0;
    }

    const next = getKeyboardTarget(event, focusedDay);

    if (next === null) {
      return void 0;
    }

    event.preventDefault();

    if (isDayDisabled(next)) {
      return void 0;
    }

    setFocusedDay(next);
    shouldFocusRef.current = true;
    listRef.current?.ensureRowVisible(getMonthIndexOfDay(next), getWeekOfMonth(next));
  };

  const isRangePending = isRange && draft.from !== null && draft.to === null;

  const handleFieldFocus = (edge: 'from' | 'to') => {
    if (isEdgeControlled && props.mode === 'range') {
      props.onActiveEdgeChange?.(edge);
      return void 0;
    }

    setDraft((current) => ({ ...current, edge }));
  };

  const handleMouseOver = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isRangePending || !(event.target instanceof Element)) {
      return void 0;
    }

    const dayAttribute = event.target.closest('[data-day]')?.getAttribute('data-day');
    const day = dayAttribute ? Number(dayAttribute) : null;

    setHoveredDay(day !== null && !isDayDisabled(day) ? day : null);
  };

  const handleMouseLeave = () => setHoveredDay(null);

  const handleTimeChange = (part: keyof ITimeOfDay, value: number) => {
    setDraft((current) => ({ ...current, time: { ...current.time, [part]: value } }));
  };

  const handleApply = () => {
    if (draft.from !== null) {
      emitDay(draft.from, draft.time);
    }
  };

  const handleCancel = () => {
    setDraft(createDraft(props));
    props.onCancel?.();
  };

  const previewTo =
    isRangePending && hoveredDay !== null && hoveredDay >= (draft.from as TCalendarDay) ? hoveredDay : null;
  const rangeTo = isRange ? (draft.to ?? previewTo) : null;

  const renderMonth = (monthIndex: number) => (
    <Month
      monthIndex={monthIndex}
      today={today}
      rangeFrom={draft.from}
      rangeTo={rangeTo}
      focusedDay={focusedDay}
      isDayDisabled={isDayDisabled}
      onDayClick={handleDayClick}
    />
  );

  return (
    <div className={s.wrapper}>
      {showFields ? (
        <div className={s.fields}>
          {isRange ? (
            <>
              <div className={s.field}>
                <DateField
                  label={'Начало'}
                  day={draft.from}
                  isDayDisabled={isDayDisabled}
                  onCommit={(day) => handleFieldCommit('from', day)}
                  onFocus={() => handleFieldFocus('from')}
                />
              </div>
              <div className={s.field}>
                <DateField
                  label={'Конец'}
                  day={draft.to}
                  isDayDisabled={isDayDisabled}
                  onCommit={(day) => handleFieldCommit('to', day)}
                  onFocus={() => handleFieldFocus('to')}
                />
              </div>
            </>
          ) : (
            <div className={s.field}>
              <DateField
                label={isTimeSelection ? 'Дата и время' : 'Дата'}
                day={draft.from}
                time={isTimeSelection ? draft.time : undefined}
                timeMode={getFieldTimeMode(isTimeSelection, isSecondsSelection)}
                isDayDisabled={isDayDisabled}
                onCommit={(day, time) => handleFieldCommit('from', day, time)}
              />
            </div>
          )}
        </div>
      ) : null}
      <div className={s.body}>
        <div className={s.calendar}>
          <div className={s.weekdays} aria-hidden>
            {WEEKDAY_NAMES.map((name) => (
              <Typography key={name} size={'caption-l'} weight={'medium'}>
                <span className={s.weekday}>{name}</span>
              </Typography>
            ))}
          </div>
          <MonthList
            ref={listRef}
            firstMonth={firstMonth}
            lastMonth={lastMonth}
            initialMonth={initialMonthRef.current}
            renderMonth={renderMonth}
            onVisibleChange={handleVisibleChange}
            onKeyDown={handleKeyDown}
            onMouseOver={handleMouseOver}
            onMouseLeave={handleMouseLeave}
          />
        </div>
        {isTimeSelection ? (
          <div className={s.time}>
            <div className={s['time-title']}>
              <Typography size={'caption-l'} weight={'semi-bold'}>
                <span>Время</span>
              </Typography>
            </div>
            <div className={s.wheels}>
              <TimeWheel
                count={HOURS_COUNT}
                value={draft.time.hour}
                ariaLabel={'Часы'}
                onChange={(value) => handleTimeChange('hour', value)}
              />
              <Typography size={'caption-l'} weight={'medium'}>
                <span className={s.separator}>:</span>
              </Typography>
              <TimeWheel
                count={MINUTES_COUNT}
                value={draft.time.minute}
                ariaLabel={'Минуты'}
                onChange={(value) => handleTimeChange('minute', value)}
              />
              {isSecondsSelection ? (
                <>
                  <Typography size={'caption-l'} weight={'medium'}>
                    <span className={s.separator}>:</span>
                  </Typography>
                  <TimeWheel
                    count={SECONDS_COUNT}
                    value={draft.time.second}
                    ariaLabel={'Секунды'}
                    onChange={(value) => handleTimeChange('second', value)}
                  />
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
      {isTimeSelection ? (
        <Footer isApplyDisabled={draft.from === null} onApply={handleApply} onCancel={handleCancel} />
      ) : null}
    </div>
  );
};
