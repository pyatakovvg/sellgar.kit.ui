import {
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
  useTransitionStyles,
  FloatingPortal,
} from '@floating-ui/react';
import React from 'react';

import { CalendarLineIcon, CloseCircleFillIcon } from '../../../../icons';

import { DropDownWrapper } from '../../../systems/floating/drop-down-wrapper';
import { Calendar2, DEFAULT_CALENDAR_2_FORMAT } from '../calendar-2';
import { InputMask } from '../input-mask';

import type { IDateRange } from '../calendar-2';

import {
  createDayChecker,
  formatRangeText,
  formatSingleText,
  getMask,
  getPlaceholder,
  isMaskComplete,
  isMaskEmpty,
  parseRangeText,
  parseSingleText,
} from './date-picker-2.value.ts';

import type { TTextTime } from './date-picker-2.value.ts';
import type { TDatePicker2Props } from './date-picker-2.types.ts';

import cn from 'classnames';
import s from './default.module.css';

const REPLACEMENT = { _: /\d/ };
const POPOVER_OFFSET = 8;
const POPOVER_PADDING = 10;

const getTimeMode = (isTimeSelection: boolean, isSecondsSelection: boolean): TTextTime => {
  if (!isTimeSelection) {
    return 'none';
  }

  return isSecondsSelection ? 'seconds' : 'minutes';
};

export const DatePicker2: React.FC<TDatePicker2Props> = (props) => {
  const { disabled } = props;
  const timeZone = props.displayTimeZone;
  const format = props.format ?? DEFAULT_CALENDAR_2_FORMAT;
  const isRange = props.mode === 'range';
  const isTimeSelection = props.mode !== 'range' && Boolean(props.timeSelection);
  const isSecondsSelection = props.mode !== 'range' && Boolean(props.timeSelection && props.secondsSelection);
  const timeMode = getTimeMode(isTimeSelection, isSecondsSelection);
  const mask = getMask(isRange, timeMode);

  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const pointerInsideRef = React.useRef(false);
  const [open, setOpen] = React.useState(false);
  const [shouldFocusCalendar, setShouldFocusCalendar] = React.useState(false);
  const [isInvalid, setInvalid] = React.useState(false);

  const isOpen = open && !disabled;
  const valueText =
    props.mode === 'range' ? formatRangeText(props.value, timeZone) : formatSingleText(props.value, timeMode, timeZone);

  const isDayDisabled = React.useMemo(
    () =>
      createDayChecker(
        { minDate: props.minDate, maxDate: props.maxDate, minMonth: props.minMonth, maxMonth: props.maxMonth },
        props.isDateDisabled,
        timeZone,
      ),
    [props.minDate, props.maxDate, props.minMonth, props.maxMonth, props.isDateDisabled, timeZone],
  );

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled || nextOpen === open) {
      return void 0;
    }

    setOpen(nextOpen);

    if (nextOpen) {
      props.onFocus?.();
    } else {
      props.onBlur?.();
    }
  };

  const middleware = [offset(POPOVER_OFFSET), flip({ padding: POPOVER_PADDING }), shift({ padding: POPOVER_PADDING })];

  if (!isTimeSelection) {
    middleware.push(
      size({
        apply({ rects, elements }) {
          Object.assign(elements.floating.style, {
            width: `${rects.reference.width}px`,
            minWidth: 'var(--numbers-320)',
            maxWidth: 'var(--numbers-400)',
          });
        },
        padding: POPOVER_PADDING,
      }),
    );
  }

  const floating = useFloating({
    open: isOpen,
    onOpenChange: (nextOpen, _event, reason) => {
      handleOpenChange(nextOpen);

      if (reason === 'escape-key') {
        inputRef.current?.focus();
      }
    },
    placement: 'bottom-start',
    whileElementsMounted: autoUpdate,
    middleware,
  });
  const dismiss = useDismiss(floating.context);
  const role = useRole(floating.context, { role: 'dialog' });
  const interactions = useInteractions([dismiss, role]);
  const { isMounted, styles: transitionStyles } = useTransitionStyles(floating.context);

  const resetText = React.useCallback(() => {
    if (inputRef.current) {
      inputRef.current.value = valueText;
    }

    setInvalid(false);
  }, [valueText]);

  React.useLayoutEffect(() => {
    if (inputRef.current !== document.activeElement || !isInvalid) {
      resetText();
    }
  }, [resetText, mask]);

  const closeAndFocusInput = () => {
    handleOpenChange(false);
    inputRef.current?.focus();
  };

  const handleSingleChange = (value: string | undefined) => {
    if (disabled || props.mode === 'range') {
      return void 0;
    }

    closeAndFocusInput();
    props.onChange?.(value);
  };

  const handleRangeChange = (value: IDateRange) => {
    if (disabled || props.mode !== 'range' || !value.from || !value.to) {
      return void 0;
    }

    closeAndFocusInput();
    props.onChange?.(value);
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const text = event.target.value;

    if (!isMaskComplete(text, mask)) {
      setInvalid(false);
      return void 0;
    }

    const options = { timeMode, format, timeZone, isDayDisabled };

    if (props.mode === 'range') {
      const range = parseRangeText(text, options);

      setInvalid(range === null);

      if (range && (range.from !== props.value?.from || range.to !== props.value?.to)) {
        props.onChange?.(range);
      }

      return void 0;
    }

    const value = parseSingleText(text, options);

    setInvalid(value === null);

    if (value !== null && value !== props.value) {
      props.onChange?.(value);
    }
  };

  const handleClear = () => {
    if (disabled) {
      return void 0;
    }

    if (inputRef.current) {
      inputRef.current.value = '';
    }

    setInvalid(false);
    props.onChange?.(undefined);
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const floatingElement = floating.refs.floating.current;
    const isFocusInside = event.relatedTarget instanceof Node && floatingElement?.contains(event.relatedTarget);

    if (pointerInsideRef.current || isFocusInside) {
      pointerInsideRef.current = false;
      return void 0;
    }

    handleOpenChange(false);

    if (isMaskEmpty(event.target.value) && valueText !== '') {
      handleClear();
      return void 0;
    }

    resetText();
  };

  const handleFloatingBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    const isInside = next instanceof Node && (event.currentTarget.contains(next) || next === inputRef.current);

    if (!isInside && !pointerInsideRef.current) {
      handleOpenChange(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'ArrowDown') {
      return void 0;
    }

    event.preventDefault();

    if (isOpen) {
      floating.refs.floating.current?.querySelector<HTMLElement>('[data-day][tabindex="0"]')?.focus();
      return void 0;
    }

    setShouldFocusCalendar(true);
    handleOpenChange(true);
  };

  const isFilled = valueText !== '';
  const clearButton =
    props.isClearable && isFilled && !disabled ? (
      <span
        className={s.clear}
        role={'button'}
        aria-label={'Очистить'}
        onMouseDown={(event) => event.preventDefault()}
        onClick={handleClear}
      >
        <CloseCircleFillIcon />
      </span>
    ) : null;
  const tailIcon =
    props.tailIcon || clearButton ? (
      <span className={s.tail}>
        {props.tailIcon}
        {clearButton}
      </span>
    ) : undefined;

  const commonCalendarProps = {
    autoFocus: shouldFocusCalendar,
    format,
    displayTimeZone: timeZone,
    minDate: props.minDate,
    maxDate: props.maxDate,
    minMonth: props.minMonth,
    maxMonth: props.maxMonth,
    showFields: props.showFields,
    isDateDisabled: props.isDateDisabled,
    onCancel: closeAndFocusInput,
  };

  return (
    <>
      <div className={s.trigger} ref={floating.refs.setReference} {...interactions.getReferenceProps()}>
        <InputMask
          ref={inputRef}
          mask={mask}
          replacement={REPLACEMENT}
          showMask
          separate
          inputMode={'numeric'}
          leadIcon={<CalendarLineIcon />}
          tailIcon={tailIcon}
          badge={props.badge}
          size={props.size}
          target={isInvalid ? 'destructive' : props.target}
          tabIndex={disabled ? -1 : props.tabIndex}
          placeholder={props.placeholder ?? getPlaceholder(isRange, timeMode)}
          disabled={disabled}
          onPointerDown={() => {
            setShouldFocusCalendar(false);
            handleOpenChange(true);
          }}
          onChange={handleTextChange}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
      </div>
      {isOpen || isMounted ? (
        <FloatingPortal>
          <DropDownWrapper
            {...interactions.getFloatingProps({
              onPointerDownCapture: () => {
                pointerInsideRef.current = true;
              },
              onPointerUpCapture: () => {
                pointerInsideRef.current = false;
              },
              onBlur: handleFloatingBlur,
            })}
            ref={floating.refs.setFloating}
            style={{ ...transitionStyles, ...floating.floatingStyles }}
          >
            <div
              className={cn(s.calendar, {
                [s['with-time']]: isTimeSelection,
                [s['with-seconds']]: isSecondsSelection,
              })}
            >
              {props.mode === 'range' ? (
                <Calendar2 {...commonCalendarProps} mode={'range'} value={props.value} onChange={handleRangeChange} />
              ) : (
                <Calendar2
                  {...commonCalendarProps}
                  mode={'single'}
                  timeSelection={isTimeSelection}
                  secondsSelection={isSecondsSelection}
                  value={props.value}
                  onChange={handleSingleChange}
                />
              )}
            </div>
          </DropDownWrapper>
        </FloatingPortal>
      ) : null}
    </>
  );
};
