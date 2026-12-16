import React from 'react';

import { bindTableHeaderScroll } from './header-scroll-sync.ts';

export const useTableHeaderScrollSync = (
  contentRef: React.RefObject<HTMLDivElement | null>,
  isEnabled: boolean,
): React.RefObject<HTMLDivElement | null> => {
  const headerRef = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    const header = headerRef.current;
    const content = contentRef.current;

    if (!isEnabled || !header || !content) return void 0;

    return bindTableHeaderScroll(header, content);
  });

  return headerRef;
};
