const findHorizontalScrollOwner = (content: HTMLElement, boundary: HTMLElement): HTMLElement | null => {
  let element = content.parentElement;

  while (element && element !== boundary) {
    if (/^(auto|scroll|overlay)$/.test(getComputedStyle(element).overflowX)) return element;

    element = element.parentElement;
  }

  return null;
};

const copyScrollLeft = (source: HTMLElement, target: HTMLElement): void => {
  if (target.scrollLeft !== source.scrollLeft) target.scrollLeft = source.scrollLeft;
};

const getWheelDeltaX = (event: WheelEvent): number => {
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return event.deltaX;

  return event.shiftKey ? event.deltaY : 0;
};

export const bindTableHeaderScroll = (header: HTMLElement, content: HTMLElement): (() => void) => {
  const boundary = header.parentElement;
  const viewport = boundary?.contains(content) ? findHorizontalScrollOwner(content, boundary) : null;

  if (!viewport) return () => {};

  const syncFromBody = () => copyScrollLeft(viewport, header);
  const syncFromHeader = () => {
    copyScrollLeft(header, viewport);
    syncFromBody();
  };
  const handleWheel = (event: WheelEvent) => {
    const deltaX = getWheelDeltaX(event);

    if (deltaX === 0) return;

    const previousScrollLeft = viewport.scrollLeft;
    viewport.scrollLeft = previousScrollLeft + deltaX;
    syncFromBody();

    if (viewport.scrollLeft !== previousScrollLeft) event.preventDefault();
  };

  syncFromBody();
  viewport.addEventListener('scroll', syncFromBody, { passive: true });
  header.addEventListener('scroll', syncFromHeader, { passive: true });
  header.addEventListener('wheel', handleWheel, { passive: false });

  return () => {
    viewport.removeEventListener('scroll', syncFromBody);
    header.removeEventListener('scroll', syncFromHeader);
    header.removeEventListener('wheel', handleWheel);
  };
};
