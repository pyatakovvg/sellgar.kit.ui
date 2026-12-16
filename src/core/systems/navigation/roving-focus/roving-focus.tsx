import React from 'react';

import { RovingFocusContext, useRovingFocusContext, type IRovingFocusContext } from './context.ts';
import { isRenderFunction, mergeRefs } from './utils.ts';

export type TRovingFocusOrientation = 'vertical' | 'horizontal';

export type TRovingFocusState = {
  hasFocus: boolean;
};

export interface IRovingFocusProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'onFocus' | 'onBlur' | 'onKeyDown' | 'children'
> {
  orientation?: TRovingFocusOrientation;
  children?: React.ReactNode | ((state: TRovingFocusState) => React.ReactNode);
}

export type TRovingFocusItemState = {
  hasFocus: boolean;
  ref: React.RefCallback<HTMLElement>;
};

export interface IRovingFocusItemProps {
  children: React.ReactElement | ((state: TRovingFocusItemState) => React.ReactNode);
}

interface IRegisteredItem {
  id: string;
  node: HTMLElement;
}

type TItemElement = React.ReactElement<{ ref?: React.Ref<HTMLElement> }>;

const ARROWS: Record<TRovingFocusOrientation, { next: string; prev: string }> = {
  vertical: { next: 'ArrowDown', prev: 'ArrowUp' },
  horizontal: { next: 'ArrowRight', prev: 'ArrowLeft' },
};

const getNextIndex = (key: string, orientation: TRovingFocusOrientation, current: number, count: number) => {
  switch (key) {
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    case ARROWS[orientation].next:
      return (current + 1) % count;
    case ARROWS[orientation].prev:
      return (current - 1 + count) % count;
    default:
      return null;
  }
};

const byDocumentOrder = (a: IRegisteredItem, b: IRegisteredItem) =>
  a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

const findItem = (items: readonly IRegisteredItem[], target: EventTarget) =>
  items.find((item) => target instanceof Node && item.node.contains(target));

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

const useOnlyItemsInTabOrder = (
  rootRef: React.RefObject<HTMLDivElement | null>,
  itemsRef: React.RefObject<IRegisteredItem[]>,
) => {
  React.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return undefined;
    }

    const update = () => {
      for (const node of root.querySelectorAll<HTMLElement>(FOCUSABLE)) {
        const isItem = itemsRef.current.some((item) => item.node === node);
        if (!isItem && node.tabIndex !== -1) {
          node.tabIndex = -1;
        }
      }
    };

    update();

    const observer = new MutationObserver(update);
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['tabindex'] });

    return () => observer.disconnect();
  }, [rootRef, itemsRef]);
};

const RovingFocusComponent: React.FC<IRovingFocusProps> = ({ orientation = 'vertical', children, ...props }) => {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const itemsRef = React.useRef<IRegisteredItem[]>([]);
  useOnlyItemsInTabOrder(rootRef, itemsRef);
  const [currentId, setCurrentId] = React.useState<string | null>(null);
  const [hasFocus, setHasFocus] = React.useState(false);

  const activate = React.useCallback((current: IRegisteredItem) => {
    for (const item of itemsRef.current) {
      item.node.tabIndex = item === current ? 0 : -1;
    }

    setCurrentId(current.id);
  }, []);

  const register = React.useCallback((id: string, node: HTMLElement) => {
    const items = itemsRef.current;
    node.tabIndex = items.length === 0 ? 0 : -1;
    items.push({ id, node });
    items.sort(byDocumentOrder);
    setCurrentId((current) => current ?? id);
  }, []);

  const unregister = React.useCallback(
    (id: string) => {
      const items = itemsRef.current;
      const index = items.findIndex((item) => item.id === id);
      if (index === -1) {
        return;
      }

      const [removed] = items.splice(index, 1);

      if (items.length === 0) {
        setCurrentId(null);
      } else if (removed.node.tabIndex === 0) {
        activate(items[0]);
      }
    },
    [activate],
  );

  const contextValue = React.useMemo<IRovingFocusContext>(
    () => ({ currentId, register, unregister }),
    [currentId, register, unregister],
  );

  const handleFocus = React.useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      if (!event.currentTarget.contains(event.target)) {
        return;
      }

      if (event.target.matches(':focus-visible')) {
        setHasFocus(true);
      }

      const item = findItem(itemsRef.current, event.target);
      if (item) {
        activate(item);
      }
    },
    [activate],
  );

  const handleBlur = React.useCallback((event: React.FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) {
      return;
    }

    setHasFocus(false);
  }, []);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.defaultPrevented) {
        return;
      }

      const items = itemsRef.current;
      const current = findItem(items, event.target);
      if (!current) {
        return;
      }

      const nextIndex = getNextIndex(event.key, orientation, items.indexOf(current), items.length);
      if (nextIndex === null) {
        return;
      }

      event.preventDefault();

      const next = items[nextIndex];
      activate(next);
      next.node.focus();
    },
    [activate, orientation],
  );

  return (
    <RovingFocusContext.Provider value={contextValue}>
      <div {...props} ref={rootRef} onFocus={handleFocus} onBlur={handleBlur} onKeyDown={handleKeyDown}>
        {isRenderFunction<TRovingFocusState>(children) ? children({ hasFocus }) : children}
      </div>
    </RovingFocusContext.Provider>
  );
};

const Item: React.FC<IRovingFocusItemProps> = ({ children }) => {
  const { currentId, register, unregister } = useRovingFocusContext();
  const id = React.useId();
  const nodeRef = React.useRef<HTMLElement | null>(null);

  const setNodeRef = React.useCallback(
    (node: HTMLElement | null) => {
      if (nodeRef.current) {
        unregister(id);
      }

      nodeRef.current = node;

      if (node) {
        register(id, node);
      }
    },
    [register, unregister, id],
  );

  const render = isRenderFunction<TRovingFocusItemState>(children) ? children : null;
  const childRef = render ? undefined : (children as TItemElement).props.ref;
  const mergedRef = React.useMemo(() => mergeRefs(setNodeRef, childRef), [setNodeRef, childRef]);

  if (render) {
    return <>{render({ hasFocus: currentId === id, ref: setNodeRef })}</>;
  }

  return React.cloneElement(children as TItemElement, { ref: mergedRef });
};

type TRovingFocus = typeof RovingFocusComponent & {
  Item: typeof Item;
};

export const RovingFocus: TRovingFocus = Object.assign(RovingFocusComponent, {
  Item,
});
