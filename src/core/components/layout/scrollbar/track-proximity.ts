type Axis = 'horizontal' | 'vertical';

/** The 4-unit track has a 24-unit proximity lane; no hit-testing overlay is needed. */
export const isPointerNearTrack = (
  point: { readonly clientX: number; readonly clientY: number },
  rect: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom' | 'width' | 'height'>,
  axis: Axis,
): boolean => {
  if (rect.width <= 0 || rect.height <= 0) return false;

  const horizontal = axis === 'horizontal';
  const padding = (horizontal ? rect.height : rect.width) * 2.5;

  return horizontal
    ? point.clientX >= rect.left &&
        point.clientX <= rect.right &&
        point.clientY >= rect.top - padding &&
        point.clientY <= rect.bottom + padding
    : point.clientY >= rect.top &&
        point.clientY <= rect.bottom &&
        point.clientX >= rect.left - padding &&
        point.clientX <= rect.right + padding;
};
