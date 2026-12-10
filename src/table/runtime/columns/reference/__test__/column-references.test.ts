import { afterEach, describe, expect, it, vi } from 'vitest';

import { createColumnRef, columnReference } from '../column-reference';
import { ColumnReferences } from '../column-references';
import { TableRuntime } from '../../../table-runtime';

import type { GeometryColumn } from '../../../../core/layout/types';
import type { ColumnReferenceBinding } from '../column-reference';

const releases: (() => void)[] = [];
const options = { rowHeight: 40, minRowHeight: 40, overscan: 2, virtual: true, sticky: true };
const fixed = (id: string, width: number): GeometryColumn => ({
  id,
  mode: 'fixed',
  width,
  floor: 0,
  max: Infinity,
  resizable: true,
});
const auto = (id: string, floor = 0): GeometryColumn => ({
  id,
  mode: 'auto',
  width: 0,
  floor,
  resizeFloor: floor,
  max: Infinity,
  measureContent: true,
  resizable: true,
});
const viewport = (width: number, left = 0) => ({
  container: width,
  width,
  height: 400,
  left,
  top: 0,
  scroll: 0,
  screenLeft: 0,
  scale: 1,
});
const setup = (columns: GeometryColumn[], bindings: ColumnReferenceBinding[], width = 600) => {
  const runtime = new TableRuntime();
  runtime.configure(columns, ['row'], [], options);
  runtime.updateViewport(viewport(width));
  const refs = new ColumnReferences(runtime);
  const release = refs.attach();
  releases.push(release);
  refs.configure(bindings);
  return { runtime, refs, release };
};
afterEach(() =>
  releases
    .splice(0)
    .reverse()
    .forEach((release) => release()),
);

describe('Column references', () => {
  it('inherits final automatic width and follows viewport and resize without measuring dependent content', () => {
    const name = createColumnRef();
    const source = setup([auto('name'), fixed('status', 100)], [{ columnId: 'name', columnRef: name }]);
    const child = setup([auto('variant'), auto('other', 40)], [{ columnId: 'variant', inherit: name }]);
    expect(child.runtime.getColumnWidth('variant')).toBe(500);
    expect(child.runtime.contentColumnIds()).toEqual(new Set(['other']));
    expect(child.runtime.beginResize('variant', 0)).toBe(false);
    source.runtime.updateViewport(viewport(800));
    expect(child.runtime.getColumnWidth('variant')).toBe(700);
    expect(source.runtime.beginResize('name', 0)).toBe(true);
    source.runtime.moveResize(100);
    expect(child.runtime.getColumnWidth('variant')).toBe(source.runtime.getColumnWidth('name'));
    source.runtime.finishResize();
    child.runtime.commitContentWidths(
      [{ columnId: 'variant', width: 5000, rowId: 'row' }],
      child.runtime.getSnapshot().contentEpoch,
    );
    expect(child.runtime.getColumnWidth('variant')).toBe(source.runtime.getColumnWidth('name'));
  });

  it('sums groups independent of order and publishes one coherent layout', () => {
    const name = createColumnRef();
    const about = createColumnRef();
    const source = setup(
      [auto('name'), auto('about')],
      [
        { columnId: 'name', columnRef: name },
        { columnId: 'about', columnRef: about },
      ],
    );
    const child = setup(
      [auto('combined'), auto('reversed')],
      [
        { columnId: 'combined', inherit: [name, about] },
        { columnId: 'reversed', inherit: [about, name] },
      ],
    );
    const publish = vi.fn();
    releases.push(child.runtime.subscribe(publish));
    source.runtime.updateViewport(viewport(800));
    expect(child.runtime.getColumnWidth('combined')).toBe(800);
    expect(child.runtime.getColumnWidth('reversed')).toBe(800);
    expect(publish).toHaveBeenCalledTimes(1);
  });

  it('follows measured source content and finalized pin widths', () => {
    const ref = createColumnRef();
    const source = setup([auto('name', 100)], [{ columnId: 'name', columnRef: ref }]);
    const child = setup([auto('linked')], [{ columnId: 'linked', inherit: ref }]);
    source.runtime.commitContentWidths(
      [
        { columnId: 'name', width: 900 },
        { columnId: 'name', width: 900, rowId: 'row' },
      ],
      source.runtime.getSnapshot().contentEpoch,
    );
    expect(child.runtime.getColumnWidth('linked')).toBe(900);
    const pin = createColumnRef();
    const pinned = setup([auto('name'), { ...fixed('pin', 180), pin: 'right' }], [{ columnId: 'pin', columnRef: pin }]);
    const dependent = setup([{ ...auto('linked'), pin: 'left' }], [{ columnId: 'linked', inherit: pin }]);
    expect(dependent.runtime.getColumnWidth('linked')).toBe(180);
    expect(pinned.runtime.beginPinResize('pin', 0, 'left')).toBe(true);
    pinned.runtime.moveResize(-40);
    pinned.runtime.finishResize();
    expect(dependent.runtime.getColumnWidth('linked')).toBe(220);
    expect(dependent.runtime.getColumnGeometry('linked')?.region).toBe('left');
  });

  it('keeps ordinary column measurement and manual width while a linked column changes', () => {
    const ref = createColumnRef();
    const source = setup([fixed('source', 100)], [{ columnId: 'source', columnRef: ref }]);
    const child = setup([auto('linked'), auto('ordinary', 40)], [{ columnId: 'linked', inherit: ref }]);
    child.runtime.commitContentWidths(
      [{ columnId: 'ordinary', width: 80, rowId: 'row' }],
      child.runtime.getSnapshot().contentEpoch,
    );
    expect(child.runtime.beginResize('ordinary', 0)).toBe(true);
    child.runtime.moveResize(100);
    child.runtime.finishResize();
    const manual = child.runtime.getColumnWidth('ordinary');
    source.runtime.beginResize('source', 0);
    source.runtime.moveResize(200);
    source.runtime.finishResize();
    expect(child.runtime.getColumnWidth('linked')).toBe(300);
    expect(child.runtime.getColumnWidth('ordinary')).toBe(manual);
    expect(child.runtime.contentColumnIds()).toEqual(new Set(['ordinary']));
  });

  it('does not update dependents during pure scroll or unchanged configuration', () => {
    const ref = createColumnRef();
    const source = setup([fixed('source', 900)], [{ columnId: 'source', columnRef: ref }]);
    const bindings = [{ columnId: 'linked', inherit: ref }];
    const child = setup([auto('linked')], bindings);
    const snapshot = child.runtime.getSnapshot();
    const apply = vi.spyOn(child.runtime, 'setInheritedWidths');
    for (let i = 0; i < 20; i++) source.runtime.updateViewport(viewport(600, i * 10));
    expect(apply).not.toHaveBeenCalled();
    child.refs.configure(bindings);
    expect(child.runtime.getSnapshot()).toBe(snapshot);
  });

  it('supports one-to-many links and chains without sharing data or row identities', () => {
    const first = createColumnRef();
    const second = createColumnRef();
    setup([fixed('source', 225)], [{ columnId: 'source', columnRef: first }]);
    const middle = setup([auto('middle')], [{ columnId: 'middle', inherit: first, columnRef: second }]);
    const end = setup([auto('end')], [{ columnId: 'end', inherit: second }]);
    const sibling = setup([auto('sibling')], [{ columnId: 'sibling', inherit: first }]);
    expect([middle, end, sibling].map(({ runtime }) => runtime.getSnapshot().widths[0])).toEqual([225, 225, 225]);
  });

  it('resolves source columns outside the horizontal virtual window', () => {
    const ref = createColumnRef();
    const source = setup(
      Array.from({ length: 30 }, (_, i) => fixed(`c${i}`, 100)),
      [{ columnId: 'c29', columnRef: ref }],
    );
    expect(source.runtime.getSnapshot().columns.some((c) => c.id === 'c29')).toBe(false);
    const child = setup([auto('linked')], [{ columnId: 'linked', inherit: ref }]);
    expect(child.runtime.getColumnWidth('linked')).toBe(100);
  });

  it('releases removed sources, restores ordinary declarations and supports reconnect', () => {
    const ref = createColumnRef();
    const source = setup([fixed('source', 225)], [{ columnId: 'source', columnRef: ref }]);
    const child = setup([auto('linked')], [{ columnId: 'linked', inherit: ref }]);
    source.refs.configure([]);
    expect(child.runtime.getColumnWidth('linked')).toBe(0);
    source.refs.configure([{ columnId: 'source', columnRef: ref }]);
    expect(child.runtime.getColumnWidth('linked')).toBe(225);
    child.refs.configure([]);
    expect(child.runtime.getColumnWidth('linked')).toBe(600);
    expect(child.runtime.contentColumnIds()).toEqual(new Set(['linked']));
    source.release();
    expect(columnReference(ref).read()).toBe(0);
    releases.push(source.refs.attach());
    expect(columnReference(ref).read()).toBe(225);
  });

  it('does not turn externally inherited widths into an intrinsic demand back to the source', () => {
    const ref = createColumnRef();
    const parent = setup([auto('source', 100)], [{ columnId: 'source', columnRef: ref }], 100);
    const child = setup([auto('linked'), fixed('tail', 300)], [{ columnId: 'linked', inherit: ref }], 100);
    // The browser measures this CSS intrinsic size; the allocated child width remains 400.
    expect(child.runtime.getSnapshot().intrinsicWidth).toBe(0);
    expect(child.runtime.getColumnWidth('linked')).toBe(100);
    expect(child.runtime.getColumnWidth('tail')).toBe(300);
    for (let i = 0; i < 5; i++)
      parent.runtime.setExpandedWidth(
        'row',
        child.runtime.getSnapshot().intrinsicWidth ?? child.runtime.getSnapshot().minimumWidth,
      );
    expect(parent.runtime.getSnapshot().total).toBe(100);
  });

  it('does not let a previous source cleanup clear the replacement source', () => {
    const ref = createColumnRef();
    const previous = setup([fixed('previous', 100)], [{ columnId: 'previous', columnRef: ref }]);
    const child = setup([auto('linked')], [{ columnId: 'linked', inherit: ref }]);
    setup([fixed('replacement', 250)], [{ columnId: 'replacement', columnRef: ref }]);
    previous.release();
    expect(child.runtime.getColumnWidth('linked')).toBe(250);
  });
});
