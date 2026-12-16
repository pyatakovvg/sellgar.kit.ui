import React from 'react';

import { fromCalendarDay, parseDisplayDate, parseDisplayTime, toCalendarDay } from '../../../../systems/date-time';
import { Field } from '../../field';
import { InputMask } from '../../input-mask';
import { Label } from '../../../status/label';

import type { ITimeOfDay, TCalendarDay } from '../../../../systems/date-time';

export type TDateFieldTime = 'none' | 'minutes' | 'seconds';

const DATE_MASK = '__.__.____';
const MASKS: Record<TDateFieldTime, string> = {
  none: DATE_MASK,
  minutes: `${DATE_MASK} __:__`,
  seconds: `${DATE_MASK} __:__:__`,
};
const PLACEHOLDERS: Record<TDateFieldTime, string> = {
  none: 'дд.мм.гггг',
  minutes: 'дд.мм.гггг чч:мм',
  seconds: 'дд.мм.гггг чч:мм:сс',
};
const REPLACEMENT = { _: /\d/ };

interface IProps {
  label: string;
  day: TCalendarDay | null;
  time?: ITimeOfDay;
  timeMode?: TDateFieldTime;
  isDayDisabled(day: TCalendarDay): boolean;
  onCommit(day: TCalendarDay, time?: ITimeOfDay): void;
  onFocus?(): void;
}

const pad = (value: number, length: number): string => String(value).padStart(length, '0');

const formatTime = (time: ITimeOfDay, mode: TDateFieldTime): string => {
  if (mode === 'none') {
    return '';
  }

  const minutes = ` ${pad(time.hour, 2)}:${pad(time.minute, 2)}`;

  return mode === 'seconds' ? `${minutes}:${pad(time.second, 2)}` : minutes;
};

const formatValue = (day: TCalendarDay | null, time: ITimeOfDay | undefined, mode: TDateFieldTime): string => {
  if (day === null) {
    return '';
  }

  const date = fromCalendarDay(day);
  const text = `${pad(date.day, 2)}.${pad(date.month + 1, 2)}.${pad(date.year, 4)}`;

  return time ? `${text}${formatTime(time, mode)}` : text;
};

const isSameTime = (left: ITimeOfDay | undefined, right: ITimeOfDay): boolean => {
  return left?.hour === right.hour && left.minute === right.minute && left.second === right.second;
};

export const DateField: React.FC<IProps> = (props) => {
  const timeMode = props.timeMode ?? 'none';
  const mask = MASKS[timeMode];
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [isInvalid, setInvalid] = React.useState(false);

  const resetText = React.useCallback(() => {
    if (inputRef.current) {
      inputRef.current.value = formatValue(props.day, props.time, timeMode);
    }

    setInvalid(false);
  }, [props.day, props.time, timeMode]);

  React.useLayoutEffect(() => {
    resetText();
  }, [resetText]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextText = event.target.value;

    if (nextText.length < mask.length || nextText.includes('_')) {
      setInvalid(false);
      return void 0;
    }

    const parsed = parseDisplayDate(nextText.slice(0, DATE_MASK.length));
    const day = parsed ? toCalendarDay(parsed.year, parsed.month, parsed.day) : null;
    const time = timeMode === 'none' ? null : parseDisplayTime(nextText.slice(DATE_MASK.length + 1));

    if (day === null || props.isDayDisabled(day) || (timeMode !== 'none' && time === null)) {
      setInvalid(true);
      return void 0;
    }

    setInvalid(false);

    if (time) {
      if (day !== props.day || !isSameTime(props.time, time)) {
        props.onCommit(day, time);
      }

      return void 0;
    }

    if (day !== props.day) {
      props.onCommit(day);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    if (event.target.value.length < mask.length || event.target.value.includes('_')) {
      resetText();
    }
  };

  return (
    <Field>
      <Field.Label>
        <Label label={props.label} />
      </Field.Label>
      <Field.Content>
        <InputMask
          key={mask}
          ref={inputRef}
          size={'xs'}
          mask={mask}
          replacement={REPLACEMENT}
          showMask
          separate
          placeholder={PLACEHOLDERS[timeMode]}
          inputMode={'numeric'}
          target={isInvalid ? 'destructive' : undefined}
          onChange={handleChange}
          onFocus={props.onFocus}
          onBlur={handleBlur}
        />
      </Field.Content>
    </Field>
  );
};
