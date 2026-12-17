import { describe, expect, it } from 'vitest';

import { getScrollbarPresentation } from '../scrollbar-presentation';

const idle = {
  horizontalAvailable: true,
  verticalAvailable: true,
  horizontalFloating: false,
  hovered: false,
  recentScroll: false,
  nearHorizontal: false,
  nearVertical: false,
  dragging: null,
} as const;

describe('Scrollbar presentation rules', () => {
  it('shows thin tracks for a hovered block and keeps them when scroll activity expires', () => {
    const hovered = { ...idle, hovered: true };
    expect(getScrollbarPresentation(hovered)).toEqual({ horizontal: 'thin', vertical: 'thin' });
    expect(getScrollbarPresentation({ ...hovered, recentScroll: true })).toEqual({
      horizontal: 'thin',
      vertical: 'thin',
    });
    expect(getScrollbarPresentation({ ...hovered, recentScroll: false })).toEqual({
      horizontal: 'thin',
      vertical: 'thin',
    });
  });

  it('shows recent scrolling without hover and hides when that activity expires', () => {
    expect(getScrollbarPresentation({ ...idle, recentScroll: true })).toEqual({
      horizontal: 'thin',
      vertical: 'thin',
    });
    expect(getScrollbarPresentation(idle)).toEqual({ horizontal: 'hidden', vertical: 'hidden' });
  });

  it('keeps only the floating horizontal track visible after leaving and scroll expiry', () => {
    const floating = { ...idle, horizontalFloating: true };
    expect(getScrollbarPresentation({ ...floating, hovered: true, recentScroll: true })).toEqual({
      horizontal: 'thin',
      vertical: 'thin',
    });
    expect(getScrollbarPresentation(floating)).toEqual({ horizontal: 'thin', vertical: 'hidden' });
    expect(getScrollbarPresentation({ ...floating, horizontalFloating: false })).toEqual({
      horizontal: 'hidden',
      vertical: 'hidden',
    });
  });

  it('expands only the nearby axis and returns to thin inside the hovered block', () => {
    expect(getScrollbarPresentation({ ...idle, hovered: true, nearHorizontal: true })).toEqual({
      horizontal: 'expanded',
      vertical: 'thin',
    });
    expect(getScrollbarPresentation({ ...idle, hovered: true, nearVertical: true })).toEqual({
      horizontal: 'thin',
      vertical: 'expanded',
    });
    expect(getScrollbarPresentation({ ...idle, hovered: true })).toEqual({ horizontal: 'thin', vertical: 'thin' });
  });

  it.each(['horizontal', 'vertical'] as const)(
    'keeps the %s thumb expanded during drag outside the block',
    (dragging) => {
      expect(getScrollbarPresentation({ ...idle, dragging })).toEqual({
        horizontal: dragging === 'horizontal' ? 'expanded' : 'thin',
        vertical: dragging === 'vertical' ? 'expanded' : 'thin',
      });
      expect(getScrollbarPresentation(idle)).toEqual({ horizontal: 'hidden', vertical: 'hidden' });
    },
  );

  it('supports proximity to a portalled track without a hovered source root', () => {
    expect(getScrollbarPresentation({ ...idle, nearHorizontal: true })).toEqual({
      horizontal: 'expanded',
      vertical: 'hidden',
    });
  });

  it('never shows a track without overflow, even when floating, near or dragging', () => {
    expect(
      getScrollbarPresentation({
        ...idle,
        horizontalAvailable: false,
        verticalAvailable: false,
        horizontalFloating: true,
        hovered: true,
        recentScroll: true,
        nearHorizontal: true,
        nearVertical: true,
        dragging: 'horizontal',
      }),
    ).toEqual({ horizontal: 'hidden', vertical: 'hidden' });
  });
});
