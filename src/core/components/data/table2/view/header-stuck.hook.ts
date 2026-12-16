import React from 'react';

const STUCK_ATTRIBUTE = 'data-stuck';
const STUCK_THRESHOLD_PX = 0.5;

export const useTableHeaderStuck = (headerRef: React.RefObject<HTMLDivElement | null>, isEnabled: boolean): void => {
  React.useEffect(() => {
    const header = headerRef.current;
    const wrapper = header?.parentElement;

    if (!isEnabled || !header || !wrapper) return void 0;

    let frameId: number | null = null;

    const update = () => {
      frameId = null;

      const wrapperBorderTop = parseFloat(getComputedStyle(wrapper).borderTopWidth) || 0;
      const offset = header.getBoundingClientRect().top - wrapper.getBoundingClientRect().top - wrapperBorderTop;

      header.toggleAttribute(STUCK_ATTRIBUTE, offset > STUCK_THRESHOLD_PX);
    };

    const scheduleUpdate = () => {
      if (frameId === null) frameId = window.requestAnimationFrame(update);
    };

    update();
    document.addEventListener('scroll', scheduleUpdate, { capture: true, passive: true });
    window.addEventListener('resize', scheduleUpdate);

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);

      document.removeEventListener('scroll', scheduleUpdate, { capture: true });
      window.removeEventListener('resize', scheduleUpdate);
      header.removeAttribute(STUCK_ATTRIBUTE);
    };
  }, [headerRef, isEnabled]);
};
