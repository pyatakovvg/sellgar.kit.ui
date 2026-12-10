// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createGeometryColumns } from '../../../core/layout/create-columns';
import { TableRuntime } from '../../table-runtime';
import { ContentWidths } from '../content-widths';
import { TableBrowser } from '../table-browser';
import { TablePresentation } from '../table-presentation';
import { SubrowMeasurements } from '../subrow-measurements';

const releases: (() => void)[] = [];
let frames: Map<number, FrameRequestCallback>;
beforeEach(() => {
  frames = new Map();
  let sequence = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++sequence, callback);
    return sequence;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return DOMRect.fromRect({
      width: Number(this.dataset.intrinsic ?? 300),
      height: Number(this.dataset.height ?? 40),
    });
  });
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1200);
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
const fixture = () => {
  const root = document.createElement('div');
  root.dataset.table = 'geometry';
  const scroller = document.createElement('div');
  scroller.style.overflowX = 'auto';
  const surface = document.createElement('div');
  const probe = document.createElement('div');
  root.append(scroller, probe);
  scroller.append(surface);
  document.body.append(root);
  probe.dataset.intrinsic = '100';
  probe.dataset.height = '0';
  for (const element of [root, scroller, surface, probe]) {
    for (const key of ['clientWidth', 'offsetWidth'])
      Object.defineProperty(element, key, { value: element === probe ? 100 : 300 });
    for (const key of ['clientHeight', 'offsetHeight']) Object.defineProperty(element, key, { value: 200 });
  }
  for (const element of [root, scroller, surface]) element.dataset.height = '200';
  const runtime = new TableRuntime();
  runtime.configure(
    createGeometryColumns([
      { columnId: 'fixed', sourceIndex: 0, width: 500 },
      { columnId: 'auto', sourceIndex: 1 },
    ]),
    ['root'],
    [],
    { rowHeight: 40, minRowHeight: 32, overscan: 0, virtual: true, sticky: false, subrows: true },
  );
  const browser = new TableBrowser(runtime);
  releases.push(browser.attach(root, surface, probe, scroller, true));
  return { root, surface, runtime, browser };
};
const flush = () => {
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach((callback) => callback(0));
};

describe('Intrinsic width browser pipeline', () => {
  it('commits an off-window subrow width without recording a hidden height constraint', () => {
    const { root, runtime, browser } = fixture();
    const heightObserver = vi.spyOn(SubrowMeasurements.prototype, 'observeEntry');
    const content = document.createElement('div');
    content.dataset.intrinsic = '180';
    content.dataset.height = '900';
    root.append(content);
    const header = document.createElement('div');
    header.dataset.intrinsic = '40';
    root.append(header);
    const before = runtime.getSnapshot().bodyHeight;
    releases.push(browser.observeHeaderContent(header, 'auto'));
    releases.push(
      browser.observeSubrowEntry(
        content,
        'root',
        runtime.getColumnGeometry('auto')!,
        {
          cellId: 'entry',
          sourceId: 'child',
          rowStart: 1,
          rowSpan: 1,
          itemIndex: 0,
          item: {},
        },
        true,
      ),
    );
    flush();
    expect(runtime.getColumnWidth('auto')).toBe(180);
    expect(runtime.getSnapshot().measurementColumns).toEqual([]);
    expect(runtime.getSnapshot().bodyHeight).toBe(before);
    expect(heightObserver).not.toHaveBeenCalled();
  });

  it('excludes measurement entries from visible grid placement and clears stale geometry', () => {
    const { root, surface, runtime } = fixture();
    const cell = document.createElement('div');
    cell.dataset.columnId = 'auto';
    cell.dataset.columnRegion = 'center';
    cell.dataset.tableMeasurement = 'true';
    cell.style.cssText = 'width:300px;grid-column:2;grid-row:1 / span 4;position:sticky';
    const entry = document.createElement('div');
    entry.dataset.subrowEntry = 'entry';
    entry.dataset.subrowStart = '2';
    entry.dataset.subrowSpan = '3';
    cell.append(entry);
    root.append(cell);
    new TablePresentation().apply(root, surface, runtime.getSnapshot(), undefined, runtime);
    expect(cell.style.width).toBe('');
    expect(cell.style.gridColumn).toBe('');
    expect(cell.style.gridRow).toBe('');
    expect(cell.style.position).toBe('');
    expect(entry.style.gridRow).toBe('');
  });

  it('reports root identity, preserves insets and invalidates changed widths after probe cleanup', async () => {
    const root = document.createElement('div');
    root.dataset.table = 'geometry';
    document.body.append(root);
    const invalidate = vi.fn(() => expect(root.querySelector('[data-table-content-probe]')!.children).toHaveLength(0));
    const widths = new ContentWidths(vi.fn(), invalidate);
    releases.push(widths.attach(root));
    const content = document.createElement('div');
    content.dataset.intrinsic = '180';
    content.style.padding = '8px 12px';
    root.append(content);
    releases.push(widths.observe(content, 'auto', 'root'));
    expect(widths.measure(1, 1, new Set(['auto']))).toEqual([{ columnId: 'auto', rowId: 'root', width: 180 }]);
    content.dataset.intrinsic = '60';
    await Promise.resolve();
    expect(widths.measure(1, 1, new Set(['auto']))).toEqual([{ columnId: 'auto', rowId: 'root', width: 60 }]);
    expect(invalidate).toHaveBeenCalledWith(['auto']);
  });
});
