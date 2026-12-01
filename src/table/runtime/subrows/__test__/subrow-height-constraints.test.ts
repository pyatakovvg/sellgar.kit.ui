import { describe, expect, it, vi } from 'vitest';

import { SubrowHeightConstraints } from '../subrow-height-constraints';
import { SubrowLayouts } from '../subrow-layouts';

const prepare = () => {
  const layouts = new SubrowLayouts();
  layouts.configure(
    { groupId: 'items', columnIds: ['price', 'stock'], accessor: (data) => (data as { items: object[] }).items },
    ['name'],
  );
  const data = { items: [{ label: 'one' }, { label: 'two' }] };
  const layout = layouts.prepare('root', data);
  const cache = new SubrowHeightConstraints();
  const widths = new Map([
    ['name', 200],
    ['price', 120],
    ['stock', 80],
  ]);
  cache.configure(layout, { widths, epoch: 1 });
  return { layouts, data, layout, cache, widths };
};

describe('Subrow height constraints', () => {
  it('publishes one constraint array for a batch of 2000 cell updates across 1000 leaf lines', () => {
    const layouts = new SubrowLayouts();
    layouts.configure(
      { groupId: 'items', columnIds: ['price', 'stock'], accessor: (data) => (data as { items: object[] }).items },
      [],
    );
    const layout = layouts.prepare('root', { items: Array.from({ length: 1000 }, () => ({})) });
    const cache = new SubrowHeightConstraints();
    cache.configure(layout, {
      widths: new Map([
        ['price', 120],
        ['stock', 80],
      ]),
      epoch: 1,
    });
    const publish = vi.spyOn(cache as unknown as { publish(root: unknown): boolean }, 'publish');
    for (const entries of layout.entriesByColumn.values())
      for (const entry of entries) cache.measure('root', entry.cellId, 40, 1);
    expect(publish).not.toHaveBeenCalled();

    const constraints = cache.get('root');
    expect(constraints).toHaveLength(1000);
    expect(publish).toHaveBeenCalledOnce();
    expect(cache.get('root')).toBe(constraints);
    expect(publish).toHaveBeenCalledOnce();
    for (const entries of layout.entriesByColumn.values())
      for (const entry of entries) cache.measure('root', entry.cellId, 20, 1);
    expect(publish).toHaveBeenCalledOnce();
    expect(cache.get('root')).not.toBe(constraints);
    expect(cache.get('root').every(({ height }) => height === 20)).toBe(true);
    expect(publish).toHaveBeenCalledTimes(2);
  });

  it('compresses current maxima by range and preserves reference for smaller or equal updates', () => {
    const { layout, cache } = prepare();
    const price = layout.entriesByColumn.get('price')![0];
    const stock = layout.entriesByColumn.get('stock')![0];
    expect(cache.measure('root', price.cellId, 60, 1)).toBe(true);
    const before = cache.get('root');
    expect(cache.measure('root', stock.cellId, 30, 1)).toBe(false);
    expect(cache.get('root')).toBe(before);
    expect(cache.get('root')).toEqual([{ rowStart: 1, rowSpan: 1, height: 60 }]);
    expect(cache.measure('root', price.cellId, 60, 1)).toBe(false);
  });

  it('shrinks a previously highest cell and retains the remaining maximum', () => {
    const { layout, cache } = prepare();
    const price = layout.entriesByColumn.get('price')![0];
    const stock = layout.entriesByColumn.get('stock')![0];
    cache.measure('root', price.cellId, 200, 1);
    cache.measure('root', stock.cellId, 32, 1);
    expect(cache.measure('root', price.cellId, 20, 1)).toBe(true);
    expect(cache.get('root')).toEqual([{ rowStart: 1, rowSpan: 1, height: 32 }]);
    cache.measure('root', stock.cellId, 0, 1);
    expect(cache.get('root')).toEqual([{ rowStart: 1, rowSpan: 1, height: 20 }]);
  });

  it('retains known heights across horizontal unmounts and normal configuration repeats', () => {
    const { layout, cache, widths } = prepare();
    cache.measure('root', layout.entriesByColumn.get('price')![0].cellId, 200, 1);
    const before = cache.get('root');
    expect(cache.configure(layout, { widths: new Map(widths), epoch: 1 })).toBe(false);
    expect(cache.get('root')).toBe(before);
  });

  it('invalidates changed widths and hidden columns, preserving unchanged column measurements', () => {
    const { layout, cache, widths } = prepare();
    cache.measure('root', layout.entriesByColumn.get('price')![0].cellId, 200, 1);
    cache.measure('root', layout.entriesByColumn.get('stock')![0].cellId, 40, 1);
    widths.set('price', 240);
    expect(cache.configure(layout, { widths, epoch: 1 })).toBe(true);
    expect(cache.get('root')).toEqual([{ rowStart: 1, rowSpan: 1, height: 40 }]);
    widths.delete('stock');
    expect(cache.configure(layout, { widths, epoch: 1 })).toBe(true);
    expect(cache.get('root')).toEqual([]);
  });

  it('clears a stale content epoch and rejects stale or invalid measurements', () => {
    const { layout, cache, widths } = prepare();
    const cellId = layout.entriesByColumn.get('price')![0].cellId;
    cache.measure('root', cellId, 200, 1);
    cache.configure(layout, { widths, epoch: 2 });
    expect(cache.get('root')).toEqual([]);
    expect(cache.measure('root', cellId, 999, 1)).toBe(false);
    for (const height of [-1, Infinity, NaN]) expect(cache.measure('root', cellId, height, 2)).toBe(false);
    expect(cache.measure('absent', cellId, 20, 2)).toBe(false);
    expect(cache.measure('root', 'absent', 20, 2)).toBe(false);
  });

  it('reassigns constraints after reordering and releases removed spans and cells', () => {
    const { layout, layouts, data, cache, widths } = prepare();
    const first = layout.entriesByColumn.get('price')![0];
    cache.measure('root', first.cellId, 200, 1);
    data.items.reverse();
    cache.configure(layouts.prepare('root', data), { widths, epoch: 1 });
    expect(cache.get('root')).toEqual([{ rowStart: 2, rowSpan: 1, height: 200 }]);
    data.items.pop();
    cache.configure(layouts.prepare('root', data), { widths, epoch: 1 });
    expect(cache.get('root')).toEqual([]);
    expect(cache.measure('root', first.cellId, 999, 1)).toBe(false);
  });

  it('releases removed root caches independently', () => {
    const { layout, cache, widths } = prepare();
    cache.measure('root', layout.entriesByColumn.get('price')![0].cellId, 60, 1);
    cache.configure({ ...layout, rootId: 'second' }, { widths, epoch: 1 });
    cache.measure('second', layout.entriesByColumn.get('price')![0].cellId, 70, 1);
    cache.retain(new Set(['second']));
    expect(cache.get('root')).toEqual([]);
    expect(cache.get('second')).toEqual([{ rowStart: 1, rowSpan: 1, height: 70 }]);
  });
});
