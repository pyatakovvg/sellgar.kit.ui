import React from 'react';

import { getOverlayStack } from '../overlay-stack/get-overlay-stack.ts';

const EMPTY_SNAPSHOT = (): null => null;
const EMPTY_SUBSCRIBE = (): (() => void) => () => undefined;

export const useOverlayStack = (open: boolean, floatingDocument?: Document) => {
  const ownerDocument = floatingDocument ?? (typeof document === 'undefined' ? undefined : document);
  const stack = ownerDocument ? getOverlayStack(ownerDocument) : undefined;
  const [id] = React.useState(() => Symbol('overlay-dialog'));
  const topmost = React.useSyncExternalStore(
    stack?.subscribe ?? EMPTY_SUBSCRIBE,
    stack?.getSnapshot ?? EMPTY_SNAPSHOT,
    EMPTY_SNAPSHOT,
  );
  // Identity must remain stable for one open cycle. Capture before children mount
  // because a consumer may autofocus its own first control during the commit.
  const returnFocus = React.useMemo<React.RefObject<HTMLElement | null>>(
    () => ({
      current: open && ownerDocument && ownerDocument.activeElement instanceof HTMLElement ? ownerDocument.activeElement : null,
    }),
    [open, ownerDocument],
  );

  React.useLayoutEffect(() => {
    if (!open || !stack) return;
    return stack.register(id);
  }, [open, stack, id]);

  return { topmost: open && topmost === id, returnFocus };
};
