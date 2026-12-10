// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TableRuntime } from '../../table-runtime';
import { SubrowLayouts } from '../../subrows/subrow-layouts';
import { SubrowMeasurements } from '../subrow-measurements';

import type { SubrowHeightConstraint } from '../../subrows/subrow-height-constraint';
import type { SubrowEntry } from '../../subrows/subrow-entry';
import type { GeometryColumn } from '../../../core/layout/types';

interface Observer {
  readonly elements: Set<Element>;
  notify(): void;
}

let observers: Observer[];
const releases: (() => void)[] = [];
beforeEach(() => {
  observers = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      readonly elements = new Set<Element>();
      constructor(readonly notify: () => void) {
        observers.push(this);
      }
      observe(element: Element) {
        this.elements.add(element);
      }
      disconnect() {
        this.elements.clear();
      }
    },
  );
});
afterEach(() => {
  releases
    .splice(0)
    .reverse()
    .forEach((release) => release());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const notify = (element: Element) => {
  for (const observer of observers) if (observer.elements.has(element)) observer.notify();
};
const OPTIONS = { rowHeight: 40, minRowHeight: 32, overscan: 0, virtual: true, sticky: false, subrows: true };
const COLUMNS = ['name', 'price', 'stock'].map((id) => ({
  id,
  mode: 'fixed' as const,
  width: 200,
  floor: 0,
  max: 1000,
}));
const fixture = () => {
  const runtime = new TableRuntime();
  runtime.configure(COLUMNS, ['root'], [], OPTIONS);
  runtime.updateViewport({
    container: 600,
    width: 50,
    height: 200,
    scroll: 0,
    left: 0,
    top: 0,
    screenLeft: 0,
    scale: 1,
  });
  const layouts = new SubrowLayouts();
  layouts.configure(
    { groupId: 'items', columnIds: ['price', 'stock'], accessor: (item) => (item as { items: object[] }).items },
    ['name'],
  );
  const data = { items: [{ label: 'first' }, { label: 'second' }] };
  const layout = layouts.prepare('root', data);
  const schedule = vi.fn();
  const scale = { value: 1 };
  const present = vi.fn((line: HTMLElement, _layout: unknown, constraints: readonly SubrowHeightConstraint[]) => {
    const heights = [32, 32];
    for (const constraint of constraints)
      if (constraint.rowSpan === 1)
        heights[constraint.rowStart - 1] = Math.max(heights[constraint.rowStart - 1], constraint.height);
    const spanning = constraints.filter((constraint) => constraint.rowSpan === 2).map(({ height }) => height);
    line.dataset.height = String(Math.max(heights[0] + heights[1], ...spanning));
  });
  const measurements = new SubrowMeasurements(runtime, schedule, () => scale.value, present);
  releases.push(() => measurements.clear());
  const line = document.createElement('div');
  line.dataset.height = '64';
  document.body.append(line);
  const lineRead = vi
    .spyOn(line, 'getBoundingClientRect')
    .mockImplementation(() => DOMRect.fromRect({ height: Number(line.dataset.height) * scale.value }));
  const releaseLine = measurements.observeLine(line, layout);
  releases.push(releaseLine);
  const mount = (entry: SubrowEntry, height: number) => {
    const element = document.createElement('div');
    element.dataset.height = String(height);
    line.append(element);
    const read = vi
      .spyOn(element, 'getBoundingClientRect')
      .mockImplementation(() => DOMRect.fromRect({ height: Number(element.dataset.height) * scale.value }));
    const release = measurements.observeEntry(element, 'root', entry);
    releases.push(release);
    return { element, read, release };
  };
  return { runtime, layouts, data, layout, schedule, scale, present, measurements, line, lineRead, releaseLine, mount };
};

describe('Subrow mounted measurements', () => {
  it('invalidates cached edge contributions when root reordering changes contentEpoch without a geometry version', () => {
    const { runtime, layout, mount, measurements, line, present } = fixture();
    runtime.configure(COLUMNS, ['other', 'root'], [], OPTIONS);
    const entry = mount(layout.entriesByColumn.get('price')![0], 100);
    const cell = document.createElement('div');
    cell.dataset.subrowColumn = 'true';
    cell.style.cssText = 'height:100px;box-sizing:border-box;border-top:2px solid';
    line.append(cell);
    cell.append(entry.element);
    vi.spyOn(cell, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ height: 100 }));
    measurements.flush();
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 102 }]);
    const version = runtime.getSnapshot().version;
    const contentEpoch = runtime.getSnapshot().contentEpoch;
    runtime.configure(COLUMNS, ['root', 'other'], [], OPTIONS);
    expect(runtime.getSnapshot().version).toBe(version);
    expect(runtime.getSnapshot().contentEpoch).toBeGreaterThan(contentEpoch);
    cell.style.borderTopWidth = '0px';
    measurements.flush();
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 100 }]);
  });

  it('retains outer-cell borders only on matching first and last subrow tracks', () => {
    const { layout, mount, measurements, line, present } = fixture();
    const first = mount(layout.entriesByColumn.get('price')![0], 100);
    const last = mount(layout.entriesByColumn.get('price')![1], 80);
    const spanning = mount(layout.entriesByColumn.get('name')![0], 40);
    const cell = document.createElement('div');
    cell.dataset.subrowColumn = 'true';
    cell.style.cssText = 'height:100px;box-sizing:border-box;border-top:2px solid;border-bottom:3px solid';
    line.append(cell);
    cell.append(first.element, last.element);
    const nameCell = cell.cloneNode() as HTMLElement;
    line.append(nameCell);
    nameCell.append(spanning.element);
    vi.spyOn(cell, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ height: 100 }));
    vi.spyOn(nameCell, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ height: 100 }));
    const nativeStyle = getComputedStyle;
    const styleRead = vi.fn((element: Element) => nativeStyle(element));
    vi.stubGlobal('getComputedStyle', styleRead);
    measurements.flush();
    expect(present.mock.calls.at(-1)![2]).toEqual([
      { rowStart: 1, rowSpan: 1, height: 102 },
      { rowStart: 1, rowSpan: 2, height: 45 },
      { rowStart: 2, rowSpan: 1, height: 83 },
    ]);
    // One edge style read plus elementScale's read, shared by all entries in this outer cell.
    expect(styleRead.mock.calls.filter(([element]) => element === cell)).toHaveLength(2);
    expect(styleRead.mock.calls.filter(([element]) => element === nameCell)).toHaveLength(2);
  });

  it('normalizes CSS border widths through the same transformed coordinate space as content', () => {
    const { layout, mount, measurements, line, present, scale } = fixture();
    scale.value = 2;
    const entry = mount(layout.entriesByColumn.get('price')![0], 100);
    const cell = document.createElement('div');
    cell.dataset.subrowColumn = 'true';
    cell.style.cssText = 'height:100px;box-sizing:border-box;border-top:2px solid';
    line.append(cell);
    cell.append(entry.element);
    vi.spyOn(cell, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ height: 200 }));
    measurements.flush();
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 102 }]);
  });

  it('invalidates intrinsic width floors after deleting a wide child from the same root object', () => {
    const { runtime, layout, data, layouts, measurements, line } = fixture();
    const columns: GeometryColumn[] = COLUMNS.map((column) =>
      column.id === 'price'
        ? { id: 'price', mode: 'auto', width: 0, floor: 20, max: 1000, measureContent: true }
        : column,
    );
    runtime.configure(columns, ['root'], [], OPTIONS);
    runtime.updateViewport({ ...runtime.getSnapshot().viewport, container: 200, width: 200 });
    const before = runtime.getSnapshot().contentEpoch;
    runtime.commitContentWidths(
      [
        { columnId: 'price', width: 500 },
        { columnId: 'price', width: 500, rowId: 'root' },
      ],
      before,
    );
    expect(runtime.getColumnGeometry('price')!.width).toBe(500);

    data.items.pop();
    const changed = layouts.prepare('root', data);
    expect(changed).not.toBe(layout);
    releases.push(measurements.observeLine(line, changed));
    expect(runtime.getSnapshot().contentEpoch).toBe(before + 1);
    expect(runtime.getColumnGeometry('price')!.width).toBe(500);
    runtime.commitContentWidths(
      [
        { columnId: 'price', width: 60 },
        { columnId: 'price', width: 60, rowId: 'root' },
      ],
      runtime.getSnapshot().contentEpoch,
    );
    expect(runtime.getColumnGeometry('price')!.width).toBe(60);
  });

  it('does not invalidate width content on unchanged line observations, remounts or pause/resume', () => {
    const { runtime, measurements, line, layout, releaseLine } = fixture();
    const invalidate = vi.spyOn(runtime, 'invalidateContentWidths');
    const epoch = runtime.getSnapshot().contentEpoch;
    releases.push(measurements.observeLine(line, layout));
    releaseLine();
    measurements.pause();
    measurements.resume();
    releases.push(measurements.observeLine(line, layout));
    expect(invalidate).not.toHaveBeenCalled();
    expect(runtime.getSnapshot().contentEpoch).toBe(epoch);

    measurements.retain(new Set());
    releases.push(measurements.observeLine(line, layout));
    expect(invalidate).not.toHaveBeenCalled();
    measurements.clear();
    releases.push(measurements.observeLine(line, layout));
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('pauses and resumes existing observers across browser reattachment without React re-registration', () => {
    const { layout, mount, measurements, schedule, present } = fixture();
    const entry = mount(layout.entriesByColumn.get('price')![0], 200);
    measurements.flush();
    const entryObserver = observers.find((observer) => observer.elements.has(entry.element))!;
    const observerCount = observers.length;
    measurements.pause();
    schedule.mockClear();
    entry.read.mockClear();
    entry.element.dataset.height = '40';
    entryObserver.notify();
    expect(schedule).not.toHaveBeenCalled();
    expect(measurements.flush()).toEqual([]);
    expect(entry.read).not.toHaveBeenCalled();

    measurements.resume();
    expect(observers).toHaveLength(observerCount);
    expect(entryObserver.elements.has(entry.element)).toBe(true);
    expect(schedule).toHaveBeenCalledOnce();
    expect(measurements.flush()[0].height).toBe(72);
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 40 }]);
    entry.element.dataset.height = '100';
    notify(entry.element);
    expect(measurements.flush()[0].height).toBe(132);
  });

  it('resumes registrations added while paused and respects their cleanup before reattachment', () => {
    const { layout, mount, measurements } = fixture();
    measurements.pause();
    const retained = mount(layout.entriesByColumn.get('price')![0], 80);
    const removed = mount(layout.entriesByColumn.get('stock')![0], 200);
    removed.release();
    measurements.resume();
    expect(measurements.flush()[0].height).toBe(112);
    expect(retained.read).toHaveBeenCalledOnce();
    expect(removed.read).not.toHaveBeenCalled();
  });

  it('indexes a remounted line locally instead of scanning 1000 unrelated entry readers', () => {
    const { layout, line, mount, measurements } = fixture();
    mount(layout.entriesByColumn.get('price')![0], 40);
    for (let index = 0; index < 1000; index++) {
      const element = document.createElement('div');
      releases.push(measurements.observeEntry(element, `other:${index}`, layout.entriesByColumn.get('price')![0]));
    }
    measurements.flush();
    const internals = measurements as unknown as {
      entries: Map<HTMLElement, unknown>;
      dirtyEntries: Set<HTMLElement>;
    };
    const scan = vi.spyOn(internals.entries, 'values');
    releases.push(measurements.observeLine(line, layout));
    expect(scan).not.toHaveBeenCalled();
    expect(internals.dirtyEntries.size).toBe(1);
    scan.mockRestore();
  });

  it('presents constraints before measuring the whole natural line and normalizes the scale', () => {
    const { layout, mount, measurements, present, scale } = fixture();
    scale.value = 2;
    mount(layout.entriesByColumn.get('price')![0], 200);
    expect(measurements.flush()).toEqual([{ kind: 'line', rowId: 'root', height: 232, version: expect.any(Number) }]);
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 200 }]);
  });

  it('performs no DOM reads or presentation during a clean flush, including horizontal scroll', () => {
    const { runtime, layout, mount, measurements, present, lineRead } = fixture();
    const entry = mount(layout.entriesByColumn.get('price')![0], 80);
    measurements.flush();
    entry.read.mockClear();
    lineRead.mockClear();
    present.mockClear();
    runtime.updateViewport({ ...runtime.getSnapshot().viewport, left: 400 });
    expect(measurements.flush()).toEqual([]);
    expect(entry.read).not.toHaveBeenCalled();
    expect(lineRead).not.toHaveBeenCalled();
    expect(present).not.toHaveBeenCalled();
  });

  it('reads only a dirty entry and releases a previous maximum when its natural content shrinks', () => {
    const { layout, mount, measurements, present } = fixture();
    const first = mount(layout.entriesByColumn.get('price')![0], 200);
    const second = mount(layout.entriesByColumn.get('stock')![0], 40);
    measurements.flush();
    first.read.mockClear();
    second.read.mockClear();
    first.element.dataset.height = '20';
    notify(first.element);
    expect(first.read).not.toHaveBeenCalled();
    expect(measurements.flush()[0].height).toBe(72);
    expect(first.read).toHaveBeenCalledOnce();
    expect(second.read).not.toHaveBeenCalled();
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 40 }]);
  });

  it('keeps a horizontally unmounted column height even when absent from the rendered column window', () => {
    const { runtime, layout, mount, measurements, line, present } = fixture();
    expect(runtime.getSnapshot().columns.some(({ id }) => id === 'stock')).toBe(false);
    const stock = mount(layout.entriesByColumn.get('stock')![0], 200);
    measurements.flush();
    stock.release();
    stock.element.remove();
    notify(line);
    expect(measurements.flush()[0].height).toBe(232);
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 200 }]);
    measurements.pause();
    measurements.resume();
    expect(measurements.flush()[0].height).toBe(232);
  });

  it('clears obsolete constraints on a new epoch and rereads mounted entries without observer re-registration', () => {
    const { runtime, layout, mount, measurements, present } = fixture();
    const offscreen = mount(layout.entriesByColumn.get('stock')![0], 200);
    const visible = mount(layout.entriesByColumn.get('price')![0], 40);
    measurements.flush();
    offscreen.release();
    offscreen.element.remove();
    visible.read.mockClear();
    runtime.configure(COLUMNS, ['root'], ['root'], OPTIONS);
    expect(measurements.flush()[0].height).toBe(72);
    expect(visible.read).toHaveBeenCalledOnce();
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 40 }]);
  });

  it('remeasures active entries on scale changes but never reads their stretched parents', () => {
    const { layout, mount, measurements, scale } = fixture();
    const entry = mount(layout.entriesByColumn.get('price')![0], 80);
    const parent = document.createElement('div');
    entry.element.before(parent);
    parent.append(entry.element);
    const parentRead = vi.spyOn(parent, 'getBoundingClientRect');
    measurements.flush();
    entry.read.mockClear();
    scale.value = 2;
    expect(measurements.flush()[0].height).toBe(112);
    expect(entry.read).toHaveBeenCalledOnce();
    expect(parentRead).not.toHaveBeenCalled();
  });

  it('ignores callbacks and cleanups from obsolete observations of the same DOM element', () => {
    const { layout, mount, measurements, schedule } = fixture();
    const entry = mount(layout.entriesByColumn.get('price')![0], 80);
    const obsolete = observers.find((observer) => observer.elements.has(entry.element))!;
    const release = measurements.observeEntry(entry.element, 'root', layout.entriesByColumn.get('price')![0]);
    releases.push(release);
    entry.release();
    measurements.flush();
    schedule.mockClear();
    obsolete.notify();
    expect(schedule).not.toHaveBeenCalled();
    entry.element.dataset.height = '100';
    notify(entry.element);
    expect(measurements.flush()[0].height).toBe(132);
  });

  it('presents a remounted root line with retained constraints before reading it', () => {
    const { layout, mount, measurements, releaseLine, line, present } = fixture();
    const entry = mount(layout.entriesByColumn.get('price')![0], 200);
    measurements.flush();
    entry.release();
    releaseLine();
    line.remove();
    const replacement = document.createElement('div');
    document.body.append(replacement);
    vi.spyOn(replacement, 'getBoundingClientRect').mockImplementation(() =>
      DOMRect.fromRect({ height: Number(replacement.dataset.height) }),
    );
    releases.push(measurements.observeLine(replacement, layout));
    expect(measurements.flush()[0].height).toBe(232);
    expect(present.mock.calls.at(-1)![0]).toBe(replacement);
    expect(present.mock.calls.at(-1)![2]).toEqual([{ rowStart: 1, rowSpan: 1, height: 200 }]);
  });

  it('does not release a newer line observation through a stale cleanup on the same element', () => {
    const { measurements, line, layout, releaseLine, schedule } = fixture();
    const obsolete = observers.find((observer) => observer.elements.has(line))!;
    releases.push(measurements.observeLine(line, layout));
    releaseLine();
    measurements.flush();
    schedule.mockClear();
    obsolete.notify();
    expect(schedule).not.toHaveBeenCalled();
    notify(line);
    expect(schedule).toHaveBeenCalledOnce();
    expect(measurements.flush()).toHaveLength(1);
  });

  it('does not measure detached entries, and retain disconnects removed roots without reviving callbacks', () => {
    const { layout, mount, measurements, schedule } = fixture();
    const entry = mount(layout.entriesByColumn.get('price')![0], 80);
    entry.element.remove();
    measurements.flush();
    expect(entry.read).not.toHaveBeenCalled();
    measurements.retain(new Set());
    schedule.mockClear();
    for (const observer of observers) observer.notify();
    expect(schedule).not.toHaveBeenCalled();
    expect(measurements.flush()).toEqual([]);
  });
});
