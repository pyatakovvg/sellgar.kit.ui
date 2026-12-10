import { describe, expect, it } from 'vitest';

import { TableRuntime } from '../table-runtime';
import { createGeometryColumns } from '../../core/layout/create-columns';

const options = { rowHeight: 40, minRowHeight: 40, overscan: 0, virtual: true, sticky: true };
const viewport = { container: 300, width: 300, height: 79, scroll: 0, left: 0, top: 0, screenLeft: 0, scale: 1 };
const columns = createGeometryColumns([{ columnId: 'name', sourceIndex: 0, minWidth: 80 }]);
const rows = Array.from({ length: 100 }, (_, i) => `r${i}`);

describe('Header presence in layout', () => {
  it('uses the full viewport for body rows, with zero reserved height and no floating header', () => {
    const runtime = new TableRuntime();
    runtime.configure(columns, rows, [], { ...options, hasHeader: false });
    runtime.updateViewport(viewport);
    expect(runtime.getSnapshot()).toMatchObject({ headerHeight: 0, headerTop: 0, headerFloating: false });
    expect(runtime.getSnapshot().rows.map((row) => row.id)).toEqual(['r0', 'r1']);
    runtime.updateViewport({ ...viewport, scroll: 120 });
    expect(runtime.getSnapshot()).toMatchObject({ headerHeight: 0, headerTop: 0, headerFloating: false });
    expect(runtime.getSnapshot().rows.map((row) => row.id)).toEqual(['r3', 'r4']);
    runtime.setHeaderHeight(99);
    expect(runtime.getSnapshot().headerHeight).toBe(0);
  });

  it('switches header presence without retaining height, pin state changes or data resets', () => {
    const runtime = new TableRuntime();
    const pinned = createGeometryColumns([
      { columnId: 'name', sourceIndex: 0, minWidth: 80 },
      { columnId: 'pin', sourceIndex: 1, width: 80, pinRight: true },
    ]);
    runtime.configure(pinned, rows, [], { ...options, hasHeader: true });
    runtime.updateViewport({ ...viewport, height: 200, scroll: 120 });
    runtime.setHeaderHeight(32);
    const width = runtime.getSnapshot().widths;
    expect(runtime.getSnapshot().headerFloating).toBe(true);
    runtime.configure(pinned, rows, [], { ...options, hasHeader: false });
    expect(runtime.getSnapshot()).toMatchObject({
      headerHeight: 0,
      headerTop: 0,
      headerFloating: false,
      widths: width,
    });
    runtime.configure(pinned, rows, [], { ...options, hasHeader: true });
    expect(runtime.getSnapshot()).toMatchObject({ headerHeight: 32, headerFloating: true, widths: width });
  });

  it('completes hidden auto column samples without a header measurement and requests them when headers return', () => {
    const runtime = new TableRuntime();
    const columns = createGeometryColumns([
      { columnId: 'fixed', sourceIndex: 0, width: 500 },
      ...Array.from({ length: 8 }, (_, i) => ({ columnId: `auto-${i}`, sourceIndex: i + 1, minWidth: 0 })),
    ]);
    runtime.configure(columns, ['a', 'b'], [], { ...options, hasHeader: false });
    runtime.updateViewport({ ...viewport, height: 200 });
    const first = runtime.getSnapshot();
    expect(first.measurementColumns).toHaveLength(4);
    runtime.commitContentWidths(
      first.measurementColumns!.flatMap(({ id }) => [
        { columnId: id, rowId: 'a', width: 80 },
        { columnId: id, rowId: 'b', width: 80 },
      ]),
      first.contentEpoch,
    );
    expect(runtime.getSnapshot().measurementColumns?.map((c) => c.id)).toEqual([
      'auto-4',
      'auto-5',
      'auto-6',
      'auto-7',
    ]);
    runtime.configure(columns, ['a', 'b'], [], { ...options, hasHeader: true });
    expect(runtime.getSnapshot().measurementColumns?.map((c) => c.id)).toContain('auto-3');
    expect(runtime.getSnapshot().columns.some((c) => c.id === 'auto-0')).toBe(true);
  });
});
