import { describe, expect, it } from 'vitest';

import { TableRuntime } from '../table-runtime';

const OPTIONS = { rowHeight: 40, minRowHeight: 32, overscan: 3, virtual: false, sticky: false, subrows: true };
const COLUMNS = [{ id: 'name', mode: 'fixed' as const, width: 200, floor: 0, max: 200 }];
const IDS = ['first', 'second', 'third'];
const create = () => {
  const runtime = new TableRuntime();
  runtime.configure(COLUMNS, IDS, [], OPTIONS);
  runtime.updateViewport({
    container: 200,
    width: 200,
    height: 40,
    scroll: 0,
    left: 0,
    top: 0,
    screenLeft: 0,
    scale: 1,
  });
  return runtime;
};
const measure = (runtime: TableRuntime, height: number, rowId = 'first') =>
  runtime.commitMeasurements([{ kind: 'line', rowId, height, version: runtime.getSnapshot().version }]);

describe('Subrow whole-line measurements', () => {
  it('accepts a whole-line height and permits it to shrink to the configured minimum', () => {
    const runtime = create();
    measure(runtime, 264);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(264);
    measure(runtime, 102);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(102);
    measure(runtime, 1);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(32);
  });

  it('does not allow individual root-cell heights to replace the whole grouped line', () => {
    const runtime = create();
    measure(runtime, 200);
    runtime.commitMeasurements([
      { rowId: 'first', columnId: 'name', height: 900, version: runtime.getSnapshot().version },
    ]);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(200);
  });

  it('keeps Expand additive and independent from the grouped content height', () => {
    const runtime = create();
    runtime.configure(COLUMNS, IDS, [], { ...OPTIONS, expansion: true });
    measure(runtime, 200);
    runtime.toggleExpanded('first');
    runtime.commitMeasurements([
      { kind: 'expanded', rowId: 'first', height: 70, version: runtime.getSnapshot().version },
    ]);
    expect(runtime.getRowGeometry('first')).toMatchObject({ height: 270, contentHeight: 200 });
    measure(runtime, 80);
    expect(runtime.getRowGeometry('first')).toMatchObject({ height: 150, contentHeight: 80 });
    runtime.toggleExpanded('first');
    expect(runtime.getRowGeometry('first')).toMatchObject({ height: 80, contentHeight: 80 });
  });

  it('rejects stale measurements after content changes', () => {
    const runtime = create();
    const version = runtime.getSnapshot().version;
    runtime.configure(COLUMNS, IDS, ['first'], OPTIONS);
    runtime.commitMeasurements([{ kind: 'line', rowId: 'first', height: 999, version }]);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(40);
    measure(runtime, 80);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(80);
  });

  it('preserves the visible root anchor while a preceding group grows or shrinks', () => {
    const runtime = create();
    const viewport = runtime.getSnapshot().viewport;
    runtime.updateViewport({ ...viewport, scroll: 80 });
    expect(measure(runtime, 200)).toBe(160);
    expect(runtime.getSnapshot().viewport.scroll).toBe(240);
    expect(measure(runtime, 40)).toBe(-160);
    expect(runtime.getSnapshot().viewport.scroll).toBe(80);
  });

  it('drops grouped height state on mode changes and preserves ordinary maximum-cell behavior', () => {
    const runtime = create();
    measure(runtime, 200);
    runtime.configure(COLUMNS, IDS, [], { ...OPTIONS, subrows: false });
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(40);
    measure(runtime, 900);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(40);
    const version = runtime.getSnapshot().version;
    runtime.commitMeasurements([{ rowId: 'first', columnId: 'name', height: 70, version }]);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(70);
    runtime.configure(COLUMNS, IDS, [], OPTIONS);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(40);
  });

  it('releases removed rows and does not revive their grouped measurements when readded', () => {
    const runtime = create();
    measure(runtime, 200);
    runtime.configure(COLUMNS, IDS.slice(1), [], OPTIONS);
    runtime.configure(COLUMNS, IDS, [], OPTIONS);
    expect(runtime.getRowGeometry('first')!.contentHeight).toBe(40);
  });
});
