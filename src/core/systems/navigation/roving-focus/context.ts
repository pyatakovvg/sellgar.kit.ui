import React from 'react';

export interface IRovingFocusContext {
  currentId: string | null;
  register(id: string, node: HTMLElement): void;
  unregister(id: string): void;
}

export const RovingFocusContext = React.createContext<IRovingFocusContext | null>(null);

export const useRovingFocusContext = (): IRovingFocusContext => {
  const context = React.useContext(RovingFocusContext);

  if (context === null) {
    throw new Error('RovingFocus.Item must be used inside <RovingFocus />');
  }

  return context;
};
