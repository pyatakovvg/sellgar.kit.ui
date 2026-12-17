type TrackPresentation = 'hidden' | 'thin' | 'expanded';

export interface ScrollbarPresentation {
  readonly horizontal: TrackPresentation;
  readonly vertical: TrackPresentation;
}

interface PresentationInput {
  readonly horizontalAvailable: boolean;
  readonly verticalAvailable: boolean;
  readonly horizontalFloating: boolean;
  readonly hovered: boolean;
  readonly recentScroll: boolean;
  readonly nearHorizontal: boolean;
  readonly nearVertical: boolean;
  readonly dragging: 'horizontal' | 'vertical' | null;
}

const resolveTrack = (available: boolean, visible: boolean, expanded: boolean): TrackPresentation => {
  if (!available || !visible) return 'hidden';
  return expanded ? 'expanded' : 'thin';
};

/** One owner for visibility; scrolling can expire without overriding hover, proximity or drag. */
export const getScrollbarPresentation = (input: PresentationInput): ScrollbarPresentation => {
  const active = input.hovered || input.recentScroll || input.dragging !== null;
  const expandHorizontal = input.nearHorizontal || input.dragging === 'horizontal';
  const expandVertical = input.nearVertical || input.dragging === 'vertical';

  return {
    horizontal: resolveTrack(
      input.horizontalAvailable,
      active || input.horizontalFloating || expandHorizontal,
      expandHorizontal,
    ),
    vertical: resolveTrack(input.verticalAvailable, active || expandVertical, expandVertical),
  };
};
