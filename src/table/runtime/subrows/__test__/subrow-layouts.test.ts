import { describe, expect, it } from 'vitest';

import { SubrowLayouts } from '../subrow-layouts';

import type { TableSubrowsSchema } from '../../../configurator/subrows/subrows-schema';

interface Item {
  label: string;
  children?: Item[];
}

const SCHEMA: TableSubrowsSchema = {
  groupId: 'variants',
  columnIds: ['variant'],
  accessor: (item) => (item as Item).children,
  subrows: { groupId: 'records', columnIds: ['price', 'stock'], accessor: (item) => (item as Item).children },
};
const source = (): Item => ({
  label: 'product',
  children: [
    { label: 'blue', children: [{ label: '128' }, { label: '256' }] },
    { label: 'black', children: [{ label: '512' }] },
  ],
});
const create = () => {
  const layouts = new SubrowLayouts();
  layouts.configure(SCHEMA, ['product']);
  return layouts;
};

describe('Subrow layouts', () => {
  it('projects shared tracks and spans without turning descendants into root rows', () => {
    const layout = create().prepare('root', source());
    expect(layout.lineCount).toBe(3);
    expect(
      [...layout.entriesByColumn].map(([column, entries]) => [
        column,
        entries.map((entry) => [entry.rowStart, entry.rowSpan]),
      ]),
    ).toEqual([
      ['product', [[1, 3]]],
      [
        'variant',
        [
          [1, 2],
          [3, 1],
        ],
      ],
      [
        'price',
        [
          [1, 1],
          [2, 1],
          [3, 1],
        ],
      ],
      [
        'stock',
        [
          [1, 1],
          [2, 1],
          [3, 1],
        ],
      ],
    ]);
  });

  it('retains source objects and shares source identity across columns, never cell identity', () => {
    const data = source();
    const layout = create().prepare('root', data);
    const price = layout.entriesByColumn.get('price')![0];
    const stock = layout.entriesByColumn.get('stock')![0];
    expect(price.item).toBe(data.children![0].children![0]);
    expect(price.itemIndex).toBe(0);
    expect(price.sourceId).toBe(stock.sourceId);
    expect(price.cellId).not.toBe(stock.cellId);
    expect(layout.entriesByColumn.get('product')![0].sourceId).toBe('root');
  });

  it('retains the layout and column arrays when inline accessors or freshly returned arrays change identity', () => {
    const layouts = create();
    const data = source();
    const before = layouts.prepare('root', data);
    layouts.configure({ ...SCHEMA, accessor: (item) => [...((item as Item).children ?? [])] }, ['product']);
    expect(layouts.prepare('root', data)).toBe(before);
    data.label = 'updated product';
    expect(layouts.prepare('root', data)).toBe(before);
    expect(before.entriesByColumn.get('product')![0].item).toBe(data);
  });

  it('keeps accessible ancestor labels with each entry independently of mounted columns', () => {
    const layouts = create();
    layouts.configure(
      {
        ...SCHEMA,
        label: (item) => (item as Item).label,
        subrows: { ...SCHEMA.subrows!, label: (item) => (item as Item).label },
      },
      ['product'],
    );
    const data = source();
    const before = layouts.prepare('root', data);
    expect(before.entriesByColumn.get('product')![0].label).toBeUndefined();
    expect(before.entriesByColumn.get('variant')![0].label).toBe('blue');
    expect(before.entriesByColumn.get('price')![0].label).toBe('blue, 128');
    data.children![0].label = ' azure ';
    const after = layouts.prepare('root', data);
    expect(after).not.toBe(before);
    expect(after.entriesByColumn.get('price')![0].label).toBe('azure, 128');
    data.children![0].label = ' ';
    expect(layouts.prepare('root', data).entriesByColumn.get('price')![0].label).toBe('128');
  });

  it('rereads arrays on unchanged root objects and releases removed entries', () => {
    const layouts = create();
    const data = source();
    const before = layouts.prepare('root', data);
    const first = before.entriesByColumn.get('price')![0];
    data.children![0].children!.pop();
    const after = layouts.prepare('root', data);
    expect(after).not.toBe(before);
    expect(after.lineCount).toBe(2);
    expect(after.entriesByColumn.get('price')).toHaveLength(2);
    expect(after.entriesByColumn.get('price')![0].cellId).toBe(first.cellId);
    expect(layouts.prepare('root', data)).toBe(after);
  });

  it('keeps source identities stable through reordering while updating positions and item indices', () => {
    const layouts = create();
    const data = source();
    const before = layouts.prepare('root', data).entriesByColumn.get('variant')!;
    data.children!.reverse();
    const after = layouts.prepare('root', data).entriesByColumn.get('variant')!;
    expect(after[0].cellId).toBe(before[1].cellId);
    expect(after[1].cellId).toBe(before[0].cellId);
    expect(after.map(({ itemIndex, rowStart, rowSpan }) => [itemIndex, rowStart, rowSpan])).toEqual([
      [0, 1, 1],
      [1, 2, 2],
    ]);
  });

  it('reserves a line for empty roots and branches without fabricating child data', () => {
    const layouts = create();
    const empty = layouts.prepare('empty', { label: 'empty' });
    expect(empty.lineCount).toBe(1);
    expect(empty.entriesByColumn.get('product')![0].rowSpan).toBe(1);
    expect(empty.entriesByColumn.get('variant')).toEqual([]);
    const layout = layouts.prepare('root', {
      label: 'root',
      children: [{ label: 'empty' }, { label: 'one', children: [{ label: 'record' }] }],
    });
    expect(layout.lineCount).toBe(2);
    expect(layout.entriesByColumn.get('variant')!.map(({ rowStart, rowSpan }) => [rowStart, rowSpan])).toEqual([
      [1, 1],
      [2, 1],
    ]);
    expect(layout.entriesByColumn.get('price')![0].rowStart).toBe(2);
  });

  it('scopes reused objects by root, parent and duplicate occurrence', () => {
    const shared = { label: 'same' };
    const data = {
      label: 'root',
      children: [
        { label: 'a', children: [shared, shared] },
        { label: 'b', children: [shared] },
      ],
    };
    const layouts = create();
    const before = layouts.prepare('root', data).entriesByColumn.get('price')!;
    expect(new Set(before.map(({ sourceId }) => sourceId)).size).toBe(3);
    const other = layouts.prepare('other', data).entriesByColumn.get('price')!;
    expect(other[0].sourceId).not.toBe(before[0].sourceId);
    data.children[0].children.unshift({ label: 'new' });
    const after = layouts.prepare('root', data).entriesByColumn.get('price')!;
    expect(after[1].cellId).toBe(before[0].cellId);
    expect(after[2].cellId).toBe(before[1].cellId);
  });

  it('releases removed roots while retaining identity of their source objects', () => {
    const layouts = create();
    const data = source();
    const before = layouts.prepare('root', data);
    const retained = layouts.prepare('retained', data);
    layouts.retain(new Set(['retained']));
    expect(layouts.prepare('retained', data)).toBe(retained);
    const after = layouts.prepare('root', data);
    expect(after).not.toBe(before);
    expect(after.entriesByColumn.get('price')![0].cellId).toBe(before.entriesByColumn.get('price')![0].cellId);
  });

  it('rejects malformed accessor results and non-object child items at the boundary', () => {
    const layouts = create();
    layouts.configure({ ...SCHEMA, accessor: () => 'invalid' as never }, []);
    expect(() => layouts.prepare('root', {})).toThrow(/accessor must return an array/);
    layouts.configure({ ...SCHEMA, accessor: () => [null as never] }, []);
    expect(() => layouts.prepare('root', {})).toThrow(/non-null objects/);
  });
});
