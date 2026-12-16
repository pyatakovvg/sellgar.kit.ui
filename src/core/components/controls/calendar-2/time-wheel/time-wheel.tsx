import React from 'react';

import { Typography } from '../../../content/typography';

import cn from 'classnames';
import s from './default.module.css';

interface IProps {
  count: number;
  value: number;
  ariaLabel: string;
  disabled?: boolean;
  onChange(value: number): void;
}

interface IDragState {
  pointerId: number;
  startY: number;
  startPosition: number;
  distance: number;
  samples: ISample[];
}

interface ISample {
  time: number;
  position: number;
}

const VISIBLE_ROWS = 5;
const RENDER_MARGIN_ROWS = 3;
const WHEEL_SETTLE_DELAY_MS = 120;
const SNAP_DURATION_MS = 220;
const MIN_INERTIA_DURATION_MS = 260;
const MAX_INERTIA_DURATION_MS = 900;
const INERTIA_DURATION_PER_ROW_MS = 70;
const DECELERATION_TIME_MS = 325;
const VELOCITY_WINDOW_MS = 100;
const CLICK_DISTANCE_PX = 4;
const LINE_HEIGHT_PX = 16;
const PAGE_ROWS = 5;

const mod = (value: number, divider: number): number => ((value % divider) + divider) % divider;

const easeOutCubic = (progress: number): number => 1 - (1 - progress) ** 3;

const pad = (value: number): string => String(value).padStart(2, '0');

const getNearestPosition = (position: number, value: number, count: number): number => {
  const base = Math.round(position);
  const delta = mod(value - base, count);

  return delta > count / 2 ? base + delta - count : base + delta;
};

export const TimeWheel: React.FC<IProps> = (props) => {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const positionRef = React.useRef(props.value);
  const frameRef = React.useRef(0);
  const settleTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = React.useRef<IDragState | null>(null);
  const lastEmittedRef = React.useRef(props.value);
  const onChangeRef = React.useRef(props.onChange);
  const rowHeightRef = React.useRef(0);

  const [position, setPosition] = React.useState(props.value);
  const [rowHeight, setRowHeight] = React.useState(0);

  onChangeRef.current = props.onChange;
  rowHeightRef.current = rowHeight;

  const applyPosition = React.useCallback((next: number) => {
    positionRef.current = next;
    setPosition(next);
  }, []);

  const stopMotion = React.useCallback(() => {
    cancelAnimationFrame(frameRef.current);

    if (settleTimerRef.current !== null) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const commit = React.useCallback(
    (target: number) => {
      const nextValue = mod(target, props.count);

      if (nextValue !== lastEmittedRef.current) {
        lastEmittedRef.current = nextValue;
        onChangeRef.current(nextValue);
      }
    },
    [props.count],
  );

  const animateTo = React.useCallback(
    (target: number, durationMs: number) => {
      stopMotion();

      const from = positionRef.current;
      const distance = target - from;

      if (distance === 0) {
        commit(target);
        return void 0;
      }

      const startTime = performance.now();

      const step = (time: number) => {
        const progress = Math.min((time - startTime) / durationMs, 1);

        applyPosition(from + distance * easeOutCubic(progress));

        if (progress < 1) {
          frameRef.current = requestAnimationFrame(step);
          return void 0;
        }

        applyPosition(target);
        commit(target);
      };

      frameRef.current = requestAnimationFrame(step);
    },
    [applyPosition, commit, stopMotion],
  );

  React.useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return void 0;
    }

    const measure = () => setRowHeight(container.getBoundingClientRect().height / VISIBLE_ROWS);

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const isIdle = dragRef.current === null && settleTimerRef.current === null;

    if (!isIdle || mod(Math.round(positionRef.current), props.count) === props.value) {
      lastEmittedRef.current = props.value;
      return void 0;
    }

    lastEmittedRef.current = props.value;
    animateTo(getNearestPosition(positionRef.current, props.value, props.count), SNAP_DURATION_MS);
  }, [animateTo, props.count, props.value]);

  React.useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return void 0;
    }

    const handleWheel = (event: WheelEvent) => {
      if (props.disabled || rowHeightRef.current === 0) {
        return void 0;
      }

      event.preventDefault();
      cancelAnimationFrame(frameRef.current);

      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_HEIGHT_PX : 1;
      const deltaPx = event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? rowHeightRef.current * PAGE_ROWS : unit;

      applyPosition(positionRef.current + (event.deltaY * deltaPx) / rowHeightRef.current);

      if (settleTimerRef.current !== null) {
        clearTimeout(settleTimerRef.current);
      }

      settleTimerRef.current = setTimeout(() => {
        settleTimerRef.current = null;
        animateTo(Math.round(positionRef.current), SNAP_DURATION_MS);
      }, WHEEL_SETTLE_DELAY_MS);
    };

    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => container.removeEventListener('wheel', handleWheel);
  }, [animateTo, applyPosition, props.disabled]);

  React.useEffect(() => stopMotion, [stopMotion]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (props.disabled || event.button !== 0 || rowHeight === 0) {
      return void 0;
    }

    stopMotion();
    event.currentTarget.setPointerCapture(event.pointerId);

    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startPosition: positionRef.current,
      distance: 0,
      samples: [{ time: event.timeStamp, position: positionRef.current }],
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return void 0;
    }

    const offsetPx = event.clientY - drag.startY;
    const next = drag.startPosition - offsetPx / rowHeight;

    drag.distance = Math.max(drag.distance, Math.abs(offsetPx));
    drag.samples.push({ time: event.timeStamp, position: next });

    while (drag.samples.length > 2 && event.timeStamp - drag.samples[0].time > VELOCITY_WINDOW_MS) {
      drag.samples.shift();
    }

    applyPosition(next);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return void 0;
    }

    dragRef.current = null;

    if (drag.distance < CLICK_DISTANCE_PX) {
      const bounds = event.currentTarget.getBoundingClientRect();
      const centerY = bounds.top + bounds.height / 2;
      const target = Math.round(positionRef.current + (event.clientY - centerY) / rowHeight);

      animateTo(target, SNAP_DURATION_MS);
      return void 0;
    }

    const first = drag.samples[0];
    const last = drag.samples[drag.samples.length - 1];
    const elapsedMs = last.time - first.time;
    const velocity = elapsedMs > 0 ? (last.position - first.position) / elapsedMs : 0;
    const target = Math.round(positionRef.current + velocity * DECELERATION_TIME_MS);
    const durationMs = Math.min(
      Math.max(Math.abs(target - positionRef.current) * INERTIA_DURATION_PER_ROW_MS, MIN_INERTIA_DURATION_MS),
      MAX_INERTIA_DURATION_MS,
    );

    animateTo(target, durationMs);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const base = Math.round(positionRef.current);
    const steps: Record<string, number> = {
      ArrowUp: -1,
      ArrowDown: 1,
      PageUp: -PAGE_ROWS,
      PageDown: PAGE_ROWS,
    };
    const step = steps[event.key];

    if (props.disabled || step === undefined) {
      return void 0;
    }

    event.preventDefault();
    animateTo(base + step, SNAP_DURATION_MS);
  };

  const items: React.ReactNode[] = [];
  const centerOffset = ((VISIBLE_ROWS - 1) / 2) * rowHeight;
  const selectedIndex = Math.round(position);

  if (rowHeight > 0) {
    for (
      let index = Math.floor(position) - RENDER_MARGIN_ROWS;
      index <= Math.ceil(position) + RENDER_MARGIN_ROWS;
      index++
    ) {
      items.push(
        <Typography key={index} size={'caption-l'} weight={'medium'}>
          <div
            className={cn(s.item, { [s['is-selected']]: index === selectedIndex })}
            style={{ transform: `translateY(${(index - position) * rowHeight + centerOffset}px)` }}
            aria-hidden
          >
            {pad(mod(index, props.count))}
          </div>
        </Typography>,
      );
    }
  }

  return (
    <div
      ref={containerRef}
      className={cn(s.wrapper, { [s['is-disabled']]: props.disabled })}
      role={'spinbutton'}
      aria-label={props.ariaLabel}
      aria-valuemin={0}
      aria-valuemax={props.count - 1}
      aria-valuenow={props.value}
      aria-valuetext={pad(props.value)}
      aria-disabled={props.disabled}
      tabIndex={props.disabled ? -1 : 0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className={s.highlight} />
      {items}
    </div>
  );
};
