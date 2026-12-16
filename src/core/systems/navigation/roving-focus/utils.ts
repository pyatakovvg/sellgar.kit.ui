import React from 'react';

export const mergeRefs = <TElement>(
  ...refs: readonly (React.Ref<TElement> | undefined)[]
): React.RefCallback<TElement> => {
  return (node) => {
    for (const ref of refs) {
      if (!ref) {
        continue;
      }

      if (typeof ref === 'function') {
        ref(node);
        continue;
      }

      ref.current = node;
    }
  };
};

export const isRenderFunction = <TState>(
  children: React.ReactNode | ((state: TState) => React.ReactNode),
): children is (state: TState) => React.ReactNode => {
  return typeof children === 'function';
};
