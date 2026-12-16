import React from 'react';

import { useMonthLayout } from './use-month-layout.hook.ts';

import s from './default.module.css';

export interface IMonthListHandle {
  scrollToMonth(monthIndex: number, behavior?: ScrollBehavior): void;
  ensureRowVisible(monthIndex: number, weekIndex: number): void;
  getContainer(): HTMLDivElement | null;
}

interface IProps {
  ref?: React.Ref<IMonthListHandle>;
  firstMonth: number;
  lastMonth: number;
  initialMonth: number;
  renderMonth(monthIndex: number): React.ReactNode;
  onVisibleChange?(): void;
  onKeyDown?(event: React.KeyboardEvent<HTMLDivElement>): void;
  onMouseOver?(event: React.MouseEvent<HTMLDivElement>): void;
  onMouseLeave?(event: React.MouseEvent<HTMLDivElement>): void;
}

interface IMeasurements {
  rowHeight: number;
  titleHeight: number;
  viewportHeight: number;
}

const EMPTY_MEASUREMENTS: IMeasurements = { rowHeight: 0, titleHeight: 0, viewportHeight: 0 };

export const MonthList: React.FC<IProps> = ({ ref, onVisibleChange, ...props }) => {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const rowProbeRef = React.useRef<HTMLDivElement | null>(null);
  const titleProbeRef = React.useRef<HTMLDivElement | null>(null);
  const frameRef = React.useRef(0);
  const initialMonthRef = React.useRef(props.initialMonth);
  const isPositionedRef = React.useRef(false);

  const [measurements, setMeasurements] = React.useState<IMeasurements>(EMPTY_MEASUREMENTS);
  const [scrollTop, setScrollTop] = React.useState(0);

  const layout = useMonthLayout(props.firstMonth, props.lastMonth, measurements.rowHeight, measurements.titleHeight);

  React.useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return void 0;
    }

    const measure = () => {
      const next: IMeasurements = {
        rowHeight: rowProbeRef.current?.getBoundingClientRect().height ?? 0,
        titleHeight: titleProbeRef.current?.getBoundingClientRect().height ?? 0,
        viewportHeight: container.clientHeight,
      };

      setMeasurements((current) => {
        const isSame =
          current.rowHeight === next.rowHeight &&
          current.titleHeight === next.titleHeight &&
          current.viewportHeight === next.viewportHeight;

        return isSame ? current : next;
      });
    };

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container || isPositionedRef.current || measurements.rowHeight === 0) {
      return void 0;
    }

    isPositionedRef.current = true;
    container.scrollTop = layout.getMonthTop(initialMonthRef.current);
    setScrollTop(container.scrollTop);
  }, [layout, measurements.rowHeight]);

  React.useEffect(() => {
    return () => cancelAnimationFrame(frameRef.current);
  }, []);

  React.useImperativeHandle(
    ref,
    () => ({
      scrollToMonth: (monthIndex: number, behavior: ScrollBehavior = 'auto') => {
        containerRef.current?.scrollTo({ top: layout.getMonthTop(monthIndex), behavior });
      },
      ensureRowVisible: (monthIndex: number, weekIndex: number) => {
        const container = containerRef.current;

        if (!container) {
          return void 0;
        }

        const rowTop = layout.getMonthTop(monthIndex) + layout.titleHeight + weekIndex * layout.rowHeight;
        const rowBottom = rowTop + layout.rowHeight;

        if (rowTop - layout.titleHeight < container.scrollTop) {
          container.scrollTop = rowTop - layout.titleHeight;
        } else if (rowBottom > container.scrollTop + container.clientHeight) {
          container.scrollTop = rowBottom - container.clientHeight;
        }
      },
      getContainer: () => containerRef.current,
    }),
    [layout],
  );

  const handleScroll = () => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      setScrollTop(containerRef.current?.scrollTop ?? 0);
    });
  };

  const visibleMonths: number[] = [];

  if (measurements.rowHeight > 0) {
    const overscan = measurements.viewportHeight;
    const start = layout.findMonthAt(Math.max(scrollTop - overscan, 0));
    const bottom = scrollTop + measurements.viewportHeight + overscan;

    for (let monthIndex = start; monthIndex <= props.lastMonth; monthIndex++) {
      if (layout.getMonthTop(monthIndex) > bottom) {
        break;
      }

      visibleMonths.push(monthIndex);
    }
  }

  const firstVisibleMonth = visibleMonths.length > 0 ? visibleMonths[0] : null;
  const lastVisibleMonth = visibleMonths.length > 0 ? visibleMonths[visibleMonths.length - 1] : null;

  React.useEffect(() => {
    if (firstVisibleMonth !== null) {
      onVisibleChange?.();
    }
  }, [firstVisibleMonth, lastVisibleMonth, onVisibleChange]);

  return (
    <div
      ref={containerRef}
      className={s.scroller}
      onScroll={handleScroll}
      onKeyDown={props.onKeyDown}
      onMouseOver={props.onMouseOver}
      onMouseLeave={props.onMouseLeave}
    >
      <div className={s.probes} aria-hidden>
        <div ref={rowProbeRef} className={s['row-probe']} />
        <div ref={titleProbeRef} className={s['title-probe']} />
      </div>
      <div className={s.content} style={{ height: layout.totalHeight }}>
        {visibleMonths.map((monthIndex) => (
          <div
            key={monthIndex}
            className={s.item}
            style={{ transform: `translateY(${layout.getMonthTop(monthIndex)}px)` }}
          >
            {props.renderMonth(monthIndex)}
          </div>
        ))}
      </div>
    </div>
  );
};
