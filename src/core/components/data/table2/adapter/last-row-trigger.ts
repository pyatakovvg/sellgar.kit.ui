import React from 'react';

import type { TableDataLineSnapshot } from '../runtime/types.ts';

export interface TableLastRowTriggerConfig<T> {
  onLastRowVisible(row: T): void;
  rootMargin?: number;
  threshold?: number;
}

interface TableLastRowTriggerInput<T> {
  line: TableDataLineSnapshot<T> | null;
  config?: TableLastRowTriggerConfig<T>;
}

const createRootMargin = (rootMargin: number | undefined, element: HTMLDivElement): string => {
  if (rootMargin != null) return `0px 0px ${rootMargin}px 0px`;

  return `0px 0px ${Math.ceil(element.getBoundingClientRect().height)}px 0px`;
};

export const useTableLastRowTrigger = <T>(input: TableLastRowTriggerInput<T>): React.RefCallback<HTMLDivElement> => {
  const [elements, setElements] = React.useState<ReadonlySet<HTMLDivElement>>(() => new Set());
  const lastTriggeredKeyRef = React.useRef<string | null>(null);
  const onLastRowVisibleRef = React.useRef<TableLastRowTriggerConfig<T>['onLastRowVisible'] | null>(null);
  const line = input.line;
  const isEnabled = Boolean(input.config);
  const triggerKey = line?.id;
  const rootMargin = input.config?.rootMargin;
  const threshold = input.config?.threshold;

  React.useEffect(() => {
    onLastRowVisibleRef.current = input.config?.onLastRowVisible ?? null;
  }, [input.config?.onLastRowVisible]);

  React.useEffect(() => {
    const [firstElement] = elements;

    if (!isEnabled || !line || !triggerKey || !firstElement) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const intersecting = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            intersecting.add(entry.target);
          } else {
            intersecting.delete(entry.target);
          }
        }

        if (intersecting.size === 0) return;
        if (lastTriggeredKeyRef.current === triggerKey) return;

        lastTriggeredKeyRef.current = triggerKey;
        onLastRowVisibleRef.current?.(line.node.data);
      },
      {
        root: null,
        rootMargin: createRootMargin(rootMargin, firstElement),
        threshold: threshold ?? 0,
      },
    );

    elements.forEach((element) => observer.observe(element));

    return () => {
      observer.disconnect();
    };
  }, [elements, isEnabled, line, rootMargin, threshold, triggerKey]);

  return React.useCallback((element: HTMLDivElement | null) => {
    if (!element) return;

    setElements((current) => new Set(current).add(element));

    return () => {
      setElements((current) => {
        const next = new Set(current);
        next.delete(element);
        return next;
      });
    };
  }, []);
};
