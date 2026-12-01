// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { TablePresentation } from '../table-presentation';
import { TableRuntime } from '../../table-runtime';
import { numbers } from '../numbers';

import type { SubrowLayout } from '../../subrows/subrow-layout';

afterEach(() => document.body.replaceChildren());

const fixture = () => {
  const root = document.createElement('div');
  root.dataset.table = 'geometry';
  root.innerHTML = `<div data-table-body><div data-table-row="root"><div data-table-line="root"
    data-table-subrows="3" data-subrow-minimum="40">
    <div role="cell" data-column-id="name" data-column-region="left" data-subrow-column="true">
      <div data-subrow-entry="entry" data-subrow-start="2" data-subrow-span="2"></div>
    </div>
    <div role="cell" data-column-id="value" data-column-region="center" data-subrow-column="true"></div>
    <div data-table-subrow-constraints></div>
    </div></div></div>`;
  document.body.append(root);
  const line = root.querySelector<HTMLElement>('[data-table-line]')!;
  const layout: SubrowLayout = { rootId: 'root', lineCount: 3, entriesByColumn: new Map() };
  const runtime = new TableRuntime();
  const options = { rowHeight: 40, minRowHeight: 40, virtual: true, sticky: false, overscan: 0, subrows: true };
  const columns = [
    { id: 'name', mode: 'fixed' as const, width: 120, floor: 100, max: 200, pin: 'left' as const },
    { id: 'value', mode: 'auto' as const, width: 0, floor: 100, max: Infinity },
  ];
  runtime.configure(columns, ['root'], [], options);
  runtime.updateViewport({
    container: 400,
    width: 400,
    height: 400,
    left: 0,
    top: 0,
    scroll: 0,
    screenLeft: 0,
    scale: 1,
  });
  const presentation = new TablePresentation();
  return { root, line, layout, runtime, presentation, options, columns };
};

describe('Subrow presentation integration', () => {
  it('keeps the inner line natural while applying root geometry and existing pin placement', () => {
    const f = fixture();
    f.line.style.height = '400px';
    f.runtime.commitMeasurements([
      { kind: 'line', rowId: 'root', height: 180, version: f.runtime.getSnapshot().version },
    ]);
    f.presentation.apply(f.root, f.root, f.runtime.getSnapshot(), undefined, f.runtime);
    expect(f.line.style.height).toBe('');
    expect(f.line.style.gridTemplateRows).toBe(`repeat(3, minmax(${numbers(40)}, auto))`);
    expect(f.root.querySelector<HTMLElement>('[data-table-row]')!.style.height).toBe(numbers(180));
    const cell = f.root.querySelector<HTMLElement>('[data-column-id="name"]')!;
    expect(cell.style.position).toBe('sticky');
    expect(cell.style.gridRow).toBe('1 / span 3');
    expect(f.root.querySelector<HTMLElement>('[data-subrow-entry]')!.style.gridRow).toBe('2 / span 2');
  });

  it('reuses constraint elements, permits shrink and removes released ranges', () => {
    const f = fixture();
    f.presentation.applySubrows(f.line, f.layout, [
      { rowStart: 1, rowSpan: 3, height: 300 },
      { rowStart: 2, rowSpan: 1, height: 200 },
    ]);
    const host = f.line.querySelector<HTMLElement>('[data-table-subrow-constraints]')!;
    const retained = host.firstElementChild as HTMLElement;
    f.presentation.applySubrows(f.line, f.layout, [{ rowStart: 1, rowSpan: 3, height: 80 }]);
    expect(host.children.length).toBe(1);
    expect(host.firstElementChild).toBe(retained);
    expect(retained.style.height).toBe(numbers(80));
    expect(retained.style.width).toBe(numbers(0));
    expect(retained.style.visibility).toBe('hidden');
    expect(retained.hasAttribute('data-column-id')).toBe(false);
    expect(f.line.querySelectorAll('[role="cell"]').length).toBe(2);
  });

  it('restores ordinary row placement when grouped mode is removed', () => {
    const f = fixture();
    f.presentation.apply(f.root, f.root, f.runtime.getSnapshot(), undefined, f.runtime);
    delete f.line.dataset.tableSubrows;
    f.root.querySelectorAll<HTMLElement>('[data-subrow-column]').forEach((cell) => delete cell.dataset.subrowColumn);
    f.runtime.configure(f.columns, ['root'], [], { ...f.options, subrows: false });
    f.presentation.invalidate();
    f.presentation.apply(f.root, f.root, f.runtime.getSnapshot(), undefined, f.runtime);
    expect(f.line.style.height).toBe(numbers(40));
    expect(f.line.style.gridTemplateRows).toBe('');
    expect(f.root.querySelector<HTMLElement>('[data-column-id="name"]')!.style.gridRow).toBe('');
  });

  it('does not place entries owned by a nested Table', () => {
    const f = fixture();
    const nested = document.createElement('div');
    nested.dataset.table = 'geometry';
    nested.innerHTML = '<div data-subrow-entry="nested" data-subrow-start="9" data-subrow-span="2"></div>';
    f.line.append(nested);
    f.presentation.apply(f.root, f.root, f.runtime.getSnapshot(), undefined, f.runtime);
    expect(nested.firstElementChild!.getAttribute('style')).toBeNull();
  });
});
