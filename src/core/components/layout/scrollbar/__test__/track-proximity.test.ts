import { describe, expect, it } from 'vitest';

import { isPointerNearTrack } from '../track-proximity';

const horizontal = { left: 20, right: 220, top: 100, bottom: 104, width: 200, height: 4 };
const vertical = { left: 100, right: 104, top: 20, bottom: 220, width: 4, height: 200 };

describe('Scrollbar proximity lane', () => {
  it('detects approach before the pointer reaches either visible track', () => {
    expect(isPointerNearTrack({ clientX: 80, clientY: 90 }, horizontal, 'horizontal')).toBe(true);
    expect(isPointerNearTrack({ clientX: 90, clientY: 80 }, vertical, 'vertical')).toBe(true);
    expect(isPointerNearTrack({ clientX: 80, clientY: 114 }, horizontal, 'horizontal')).toBe(true);
    expect(isPointerNearTrack({ clientX: 114, clientY: 80 }, vertical, 'vertical')).toBe(true);
  });

  it('ends at the lane boundary and the actual track ends', () => {
    expect(isPointerNearTrack({ clientX: 80, clientY: 89 }, horizontal, 'horizontal')).toBe(false);
    expect(isPointerNearTrack({ clientX: 19, clientY: 102 }, horizontal, 'horizontal')).toBe(false);
    expect(isPointerNearTrack({ clientX: 115, clientY: 80 }, vertical, 'vertical')).toBe(false);
    expect(isPointerNearTrack({ clientX: 102, clientY: 221 }, vertical, 'vertical')).toBe(false);
  });

  it('follows the measured scale of a portalled track', () => {
    const scaled = { left: 10, right: 110, top: 50, bottom: 52, width: 100, height: 2 };
    expect(isPointerNearTrack({ clientX: 40, clientY: 45 }, scaled, 'horizontal')).toBe(true);
    expect(isPointerNearTrack({ clientX: 40, clientY: 44 }, scaled, 'horizontal')).toBe(false);
  });

  it('does not activate a collapsed or detached track', () => {
    expect(isPointerNearTrack({ clientX: 80, clientY: 100 }, { ...horizontal, height: 0 }, 'horizontal')).toBe(false);
    expect(isPointerNearTrack({ clientX: 100, clientY: 80 }, { ...vertical, width: 0 }, 'vertical')).toBe(false);
  });
});
