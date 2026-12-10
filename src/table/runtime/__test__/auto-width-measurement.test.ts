import { describe, expect, it } from 'vitest';

import { createGeometryColumns } from '../../core/layout/create-columns';
import { TableRuntime } from '../table-runtime';

const options = { rowHeight: 40, minRowHeight: 32, overscan: 0, virtual: true, sticky: true };
const viewport = { container: 300, width: 300, height: 200, scroll: 0, left: 0, top: 0, screenLeft: 0, scale: 1 };
const create = (count = 1, minWidth?: number, subrows = false) => {
  const runtime = new TableRuntime();
  runtime.configure(
    createGeometryColumns([
      ...Array.from({ length: 5 }, (_, index) => ({ columnId: `fixed-${index}`, sourceIndex: index, width: 500 })),
      ...Array.from({ length: count }, (_, index) => ({ columnId: `auto-${index}`, sourceIndex: index + 5, minWidth })),
    ]),
    ['a', 'b'],
    [],
    { ...options, subrows },
  );
  runtime.updateViewport(viewport);
  return runtime;
};

describe('Auto width measurement outside the virtual column window', () => {
  it.each([undefined, 0])('bootstraps an unsized column with minimum %s', (minimum) => {
    const runtime = create(1, minimum);
    const initial = runtime.getSnapshot();
    expect(initial.widths[5]).toBe(minimum ?? 40);
    expect(initial.columns.some((column) => column.id === 'auto-0')).toBe(false);
    expect(initial.measurementColumns?.map((column) => column.id)).toEqual(['auto-0']);
    expect(initial.measurementRowIds).toEqual(['a', 'b']);
    runtime.commitContentWidths(
      [
        { columnId: 'auto-0', width: 60 },
        { columnId: 'auto-0', width: 180, rowId: 'a' },
        { columnId: 'auto-0', width: 120, rowId: 'b' },
      ],
      initial.contentEpoch,
    );
    expect(runtime.getColumnWidth('auto-0')).toBe(180);
    expect(runtime.getSnapshot().measurementColumns).toEqual([]);
    runtime.updateViewport({ ...viewport, left: 2500 });
    expect(runtime.getSnapshot().columns.some((column) => column.id === 'auto-0')).toBe(true);
  });

  it('bounds hidden measurements and advances only after the current sample is complete', () => {
    const runtime = create(12);
    const first = runtime.getSnapshot();
    expect(first.measurementColumns).toHaveLength(4);
    const entries = first.measurementColumns!.flatMap(({ id }) => [
      { columnId: id, width: 20 },
      { columnId: id, width: 80, rowId: 'a' },
    ]);
    runtime.commitContentWidths(entries, first.contentEpoch);
    expect(runtime.getSnapshot().measurementColumns?.some((column) => column.id === 'auto-3')).toBe(true);
    expect(
      runtime
        .getSnapshot()
        .measurementColumns!.every(
          (column) => !runtime.getSnapshot().columns.some((normal) => normal.id === column.id),
        ),
    ).toBe(true);
    runtime.commitContentWidths(
      first.measurementColumns!.map(({ id }) => ({ columnId: id, width: 90, rowId: 'b' })),
      first.contentEpoch,
    );
    expect(runtime.getSnapshot().measurementColumns?.map((column) => column.id)).toEqual([
      'auto-4',
      'auto-5',
      'auto-6',
      'auto-7',
    ]);
  });

  it('uses root row identities for subrows without changing row height or pagination', () => {
    const runtime = create(1, undefined, true);
    const before = runtime.getSnapshot();
    runtime.commitContentWidths(
      [
        { columnId: 'auto-0', width: 40 },
        { columnId: 'auto-0', rowId: 'a', width: 110 },
        { columnId: 'auto-0', rowId: 'a', width: 240 },
        { columnId: 'auto-0', rowId: 'b', width: 150 },
      ],
      before.contentEpoch,
    );
    expect(runtime.getColumnWidth('auto-0')).toBe(240);
    expect(runtime.getSnapshot().measurementColumns).toEqual([]);
    expect(runtime.getSnapshot().rowCount).toBe(2);
    expect(runtime.getSnapshot().bodyHeight).toBe(before.bodyHeight);
  });

  it('keeps the React snapshot stable during scrolling inside an unchanged measurement window', () => {
    const runtime = create();
    const snapshot = runtime.getRenderSnapshot();
    runtime.updateViewport({ ...viewport, left: 10 });
    expect(runtime.getRenderSnapshot()).toBe(snapshot);
  });

  it('retains other committed widths until their own fresh sample arrives', () => {
    const runtime = create(2);
    const epoch = runtime.getSnapshot().contentEpoch;
    runtime.commitContentWidths(
      [
        ...['auto-0', 'auto-1'].flatMap((columnId, index) => [
          { columnId, width: index ? 240 : 180 },
          { columnId, width: index ? 240 : 180, rowId: 'a' },
          { columnId, width: index ? 240 : 180, rowId: 'b' },
        ]),
      ],
      epoch,
    );
    runtime.configure(
      createGeometryColumns([
        { columnId: 'fixed', sourceIndex: 0, width: 500 },
        { columnId: 'auto-0', sourceIndex: 1 },
        { columnId: 'auto-1', sourceIndex: 2 },
      ]),
      ['a', 'b'],
      ['a'],
      options,
    );
    expect(runtime.getColumnWidth('auto-1')).toBe(240);
    runtime.commitContentWidths(
      [
        { columnId: 'auto-0', width: 60 },
        { columnId: 'auto-0', width: 60, rowId: 'a' },
        { columnId: 'auto-0', width: 60, rowId: 'b' },
      ],
      runtime.getSnapshot().contentEpoch,
    );
    expect(runtime.getColumnWidth('auto-0')).toBe(60);
    expect(runtime.getColumnWidth('auto-1')).toBe(240);
  });

  it('finishes a sample with an empty child collection instead of blocking the queue', () => {
    const runtime = create(1, undefined, true);
    runtime.commitContentWidths(
      [
        { columnId: 'auto-0', width: 80 },
        { columnId: 'auto-0', width: 0, rowId: 'a' },
        { columnId: 'auto-0', width: 0, rowId: 'b' },
      ],
      runtime.getSnapshot().contentEpoch,
    );
    expect(runtime.getSnapshot().measurementColumns).toEqual([]);
    expect(runtime.getColumnWidth('auto-0')).toBe(80);
  });

  it('renders no hidden row samples for an empty table', () => {
    const runtime = create();
    runtime.configure(createGeometryColumns([{ columnId: 'auto', sourceIndex: 0 }]), [], [], options);
    expect(runtime.getSnapshot().measurementColumns).toEqual([]);
  });
});
