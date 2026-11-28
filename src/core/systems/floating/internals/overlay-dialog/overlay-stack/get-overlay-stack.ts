import { OverlayStack } from './overlay-stack.ts';

const STACKS = new WeakMap<Document, OverlayStack>();

export const getOverlayStack = (ownerDocument: Document): OverlayStack => {
  let stack = STACKS.get(ownerDocument);
  if (!stack) {
    stack = new OverlayStack();
    STACKS.set(ownerDocument, stack);
  }
  return stack;
};
