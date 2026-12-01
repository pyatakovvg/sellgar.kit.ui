import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Actions } from '../actions/actions';
import { Cell } from '../cell/cell';
import { Column } from '../column/column';
import { Empty } from '../empty/empty';
import { Expand } from '../expand/expand';
import { compileTableConfiguration } from '../serializer/compile-configuration';
import { Subrows } from '../subrows/subrows';

import type { TableCellRenderScope, TableConfigurationInput } from '../types';

interface RecordItem {
  quantity: number;
}

interface Variant {
  name: string;
  records: readonly RecordItem[];
}

interface Product {
  name: string;
  variants: readonly Variant[];
  children: readonly Product[];
}

const product: Product = {
  name: 'Product',
  variants: [{ name: 'Variant', records: [{ quantity: 3 }, { quantity: 8 }] }],
  children: [],
};
const data = { nodes: [product] };
const context: TableCellRenderScope<Product> = {
  row: product,
  node: { data: product, nodeId: 'row:1', parentNodeId: null, index: 0, depth: 0, hasChildren: false },
  rowIndex: 0,
  rowSelected: true,
  nodeId: 'row:1',
  columnId: 'key:name',
  columnIndex: 0,
  cellId: 'root-cell',
  lineId: 'row:1',
  ExpandTrigger: () => null,
  TreeTrigger: () => null,
};

describe('Table Subrows configuration', () => {
  it('preserves typed accessibility labels independently at each level without executing them', () => {
    const variantLabel = vi.fn((item: Variant) => item.name);
    const recordLabel = vi.fn((item: RecordItem) => `${item.quantity} items`);
    const configuration = compileTableConfiguration({
      data,
      children: ({ Subrows }) => (
        <Subrows accessor={(row) => row.variants} label={variantLabel}>
          {({ Column, Subrows }) => (
            <>
              <Column>{({ Cell }) => <Cell />}</Column>
              <Subrows accessor={(variant) => variant.records} label={recordLabel}>
                {({ Column }) => <Column>{({ Cell }) => <Cell />}</Column>}
              </Subrows>
            </>
          )}
        </Subrows>
      ),
    });

    const schema = configuration.subrows!.schema;
    expect(variantLabel).not.toHaveBeenCalled();
    expect(recordLabel).not.toHaveBeenCalled();
    expect(schema.label).toBe(variantLabel);
    expect(schema.subrows?.label).toBe(recordLabel);
    expect(schema.label?.(product.variants[0])).toBe('Variant');
    expect(schema.subrows?.label?.(product.variants[0].records[0])).toBe('3 items');
  });

  it('leaves the flat configuration shape and root renderer contract unchanged', () => {
    const configuration = compileTableConfiguration({
      data,
      children: ({ Column }) => (
        <Column key="name">
          {({ Cell }) => <Cell render={({ row, node, rowIndex }) => [row.name, node.data.name, rowIndex].join(':')} />}
        </Column>
      ),
    });

    expect(configuration).not.toHaveProperty('subrows');
    expect(configuration.columns.map((column) => column.columnId)).toEqual(['key:name']);
    expect(configuration.renderers.columns.get('key:name')?.cell(context)).toBe('Product:Product:0');
  });

  it('compiles several typed levels into shared columns and an independent source schema', () => {
    const variants = vi.fn((row: Product) => row.variants);
    const records = vi.fn((row: Variant) => row.records);
    const childRender = vi.fn((item: Variant) => item.name);
    const leafRender = vi.fn((item: RecordItem) => item.quantity);
    const configuration = compileTableConfiguration({
      data,
      children: ({ Column, Subrows }) => (
        <>
          <Column key="name">{({ Cell }) => <Cell render={({ row }) => row.name} />}</Column>
          <Subrows key="variants" accessor={variants}>
            {({ Column, Subrows }) => (
              <>
                <Column key="name" minWidth={120} pinLeft resizable>
                  {({ Head, Cell }) => (
                    <>
                      <Head label="Variant" />
                      <Cell render={({ item }) => childRender(item)} />
                    </>
                  )}
                </Column>
                <Subrows key="records" accessor={records}>
                  {({ Column }) => (
                    <Column key="name" align="right" width={80}>
                      {({ Head, Cell }) => (
                        <>
                          <Head label="Quantity" />
                          <Cell render={({ item }) => leafRender(item)} />
                        </>
                      )}
                    </Column>
                  )}
                </Subrows>
              </>
            )}
          </Subrows>
          <Column key="after">{({ Cell }) => <Cell />}</Column>
        </>
      ),
    });

    expect(variants).not.toHaveBeenCalled();
    expect(records).not.toHaveBeenCalled();
    expect(childRender).not.toHaveBeenCalled();
    expect(leafRender).not.toHaveBeenCalled();
    expect(configuration.columns.map((column) => column.sourceIndex)).toEqual([0, 1, 2, 3]);
    expect(new Set(configuration.columns.map((column) => column.columnId)).size).toBe(4);
    expect([...configuration.renderers.columns.keys()]).toEqual(['key:name', 'key:after']);

    const schema = configuration.subrows!.schema;
    const childColumn = schema.columnIds[0];
    const leafColumn = schema.subrows!.columnIds[0];

    expect(schema.accessor).toBe(variants);
    expect(schema.subrows?.accessor).toBe(records);
    expect(schema.subrows?.subrows).toBeUndefined();
    expect(configuration.columns[1]).toMatchObject({
      columnId: childColumn,
      minWidth: 120,
      pinLeft: true,
      resizable: true,
    });
    expect(configuration.columns[2]).toMatchObject({ columnId: leafColumn, align: 'right', width: 80 });
    expect(configuration.subrows!.renderers.get(childColumn)?.header).toBe('Variant');
    expect(configuration.subrows!.renderers.get(leafColumn)?.header).toBe('Quantity');
    expect(
      configuration.subrows!.renderers.get(childColumn)?.cell({
        item: product.variants[0],
        itemIndex: 0,
        root: context,
        sourceId: 'variant:1',
        cellId: 'child-cell',
      }),
    ).toBe('Variant');
    expect(
      configuration.subrows!.renderers.get(leafColumn)?.cell({
        item: product.variants[0].records[1],
        itemIndex: 1,
        root: context,
        sourceId: 'record:2',
        cellId: 'leaf-cell',
      }),
    ).toBe(8);
  });

  it('preserves the root context and defers child components, actions and sort callbacks', () => {
    const onAction = vi.fn();
    const onToggle = vi.fn();
    const Content = vi.fn(() => null);
    const content = <Content />;
    const configuration = compileTableConfiguration({
      data,
      children: ({ Subrows }) => (
        <Subrows accessor={(row) => row.variants}>
          {({ Column }) => (
            <Column key="name" sort={{ onToggle }}>
              {({ Cell, Actions }) => (
                <>
                  <Cell
                    render={({ root, itemIndex, sourceId, cellId }) => {
                      expect(root).toBe(context);
                      expect(itemIndex).toBe(4);
                      expect(sourceId).toBe('variant:4');
                      expect(cellId).toBe('cell:4');
                      return content;
                    }}
                  />
                  <Actions>
                    {({ Action }) => (
                      <Action state={true} onAction={onAction}>
                        {() => content}
                      </Action>
                    )}
                  </Actions>
                </>
              )}
            </Column>
          )}
        </Subrows>
      ),
    });

    const renderer = configuration.subrows!.renderers.values().next().value!;
    expect(
      renderer.cell({
        item: product.variants[0],
        itemIndex: 4,
        root: context,
        sourceId: 'variant:4',
        cellId: 'cell:4',
      }),
    ).toBe(content);
    expect(renderer.actions[0].render()).toBe(content);
    expect(Content).not.toHaveBeenCalled();
    expect(onAction).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
    renderer.actions[0].onAction();
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('retains root tree, selection, expansion and last-row contracts alongside Subrows', () => {
    const tree = { isUse: true, accessor: (row: Product) => row.children };
    const select = { isUse: true, onSelect: vi.fn() };
    const lastRowTrigger = { onLastRowVisible: vi.fn() };
    const handlers = { click: vi.fn() };
    const expanded = vi.fn(() => 'expanded');
    const configuration = compileTableConfiguration({
      data,
      tree,
      select,
      lastRowTrigger,
      row: { handlers },
      children: ({ Column, Subrows, Expand }) => (
        <>
          <Column key="name">{({ Cell }) => <Cell />}</Column>
          <Subrows accessor={(row) => row.variants}>
            {({ Column }) => <Column>{({ Cell }) => <Cell />}</Column>}
          </Subrows>
          <Expand render={expanded} />
        </>
      ),
    });

    expect(configuration.tree).toBe(tree);
    expect(configuration.select).toBe(select);
    expect(configuration.lastRowTrigger).toBe(lastRowTrigger);
    expect(configuration.row?.handlers).toBe(handlers);
    expect(configuration.columns[0].columnId).toBe('__table.selection__');
    expect(configuration.renderers.expanded).toBe(expanded);
    expect(expanded).not.toHaveBeenCalled();
    expect(select.onSelect).not.toHaveBeenCalled();
    expect(lastRowTrigger.onLastRowVisible).not.toHaveBeenCalled();
  });

  it('keeps keyed column identities across reorder and empty conditional declarations', () => {
    const compile = (reversed: boolean, conditional: boolean) =>
      compileTableConfiguration({
        data,
        children: ({ Column, Subrows }) => (
          <>
            <Column key="root">{({ Cell }) => <Cell />}</Column>
            <Subrows key="variants" accessor={(row) => row.variants}>
              {({ Column }) => {
                const first = (
                  <Column key="first">
                    {({ Head, Cell }) => (
                      <>
                        <Head label="first" />
                        <Cell />
                      </>
                    )}
                  </Column>
                );
                const second = (
                  <Column key="second">
                    {({ Head, Cell }) => (
                      <>
                        <Head label="second" />
                        <Cell />
                      </>
                    )}
                  </Column>
                );
                return (
                  <>
                    {conditional && <Column>{({ Cell }) => <Cell />}</Column>}
                    {reversed ? [second, first] : [first, second]}
                  </>
                );
              }}
            </Subrows>
          </>
        ),
      });
    const before = compile(false, false);
    const after = compile(true, true);
    const rendererIds = (configuration: typeof before) =>
      new Map(
        [...configuration.subrows!.renderers]
          .filter(([, renderer]) => renderer.header)
          .map(([id, renderer]) => [renderer.header, id]),
      );

    expect(before.columns[0].columnId).toBe(after.columns[0].columnId);
    expect(before.subrows!.schema.groupId).toBe(after.subrows!.schema.groupId);
    expect(rendererIds(after)).toEqual(rendererIds(before));
  });

  it('keeps keyless column identity when an earlier conditional column disappears', () => {
    const compile = (visible: boolean) =>
      compileTableConfiguration({
        data,
        children: ({ Subrows }) => (
          <Subrows accessor={(row) => row.variants}>
            {({ Column }) => (
              <>
                {visible && <Column>{({ Cell }) => <Cell />}</Column>}
                <Column>{({ Cell }) => <Cell />}</Column>
              </>
            )}
          </Subrows>
        ),
      });

    expect(compile(true).columns[1].columnId).toBe(compile(false).columns[0].columnId);
  });

  it('rejects duplicate child column keys within the same group', () => {
    expect(() =>
      compileTableConfiguration({
        data,
        children: ({ Subrows }) => (
          <Subrows accessor={(row) => row.variants}>
            {({ Column }) => [
              <Column key="same">{({ Cell }) => <Cell />}</Column>,
              <Column key="same">{({ Cell }) => <Cell />}</Column>,
            ]}
          </Subrows>
        ),
      }),
    ).toThrow('Duplicate Table column id');
  });

  it('rejects sibling Subrows at the root or inside another level', () => {
    const declarations = (
      <Subrows<Product, Product, Variant> accessor={(row) => row.variants}>
        {({ Column }) => <Column>{({ Cell }) => <Cell />}</Column>}
      </Subrows>
    );
    expect(() => compileTableConfiguration({ data, children: [declarations, declarations] })).toThrow(
      'duplicate Subrows',
    );
    expect(() =>
      compileTableConfiguration({
        data,
        children: ({ Subrows }) => (
          <Subrows accessor={(row) => row.variants}>
            {({ Subrows }) => (
              <>
                <Subrows accessor={(row) => row.records}>{() => null}</Subrows>
                <Subrows accessor={(row) => row.records}>{() => null}</Subrows>
              </>
            )}
          </Subrows>
        ),
      }),
    ).toThrow('duplicate Subrows');
  });

  it.each([
    <Empty />,
    <Expand />,
    <Actions />,
    <Column>
      <Cell />
    </Column>,
    <div />,
  ])('rejects unsupported declarations inside Subrows', (invalid) => {
    expect(() =>
      compileTableConfiguration({
        data,
        children: ({ Subrows }) => <Subrows accessor={(row) => row.variants}>{() => invalid}</Subrows>,
      }),
    ).toThrow('accepts only Column and Subrows');
  });

  it('does not execute arbitrary wrapper components while compiling a child level', () => {
    const Wrapper = vi.fn(() => <div />);
    expect(() =>
      compileTableConfiguration({
        data,
        children: ({ Subrows }) => <Subrows accessor={(row) => row.variants}>{() => <Wrapper />}</Subrows>,
      }),
    ).toThrow('accepts only Column and Subrows');
    expect(Wrapper).not.toHaveBeenCalled();
  });

  it('rejects malformed accessors and missing declaration scope functions from untyped callers', () => {
    const compile = (props: unknown) =>
      compileTableConfiguration({
        data,
        children: <Subrows {...(props as React.ComponentProps<typeof Subrows>)} />,
      } satisfies TableConfigurationInput<Product>);
    expect(() => compile({ accessor: 'variants', children: () => null })).toThrow('requires an accessor function');
    expect(() => compile({ accessor: () => [], label: 'Variant', children: () => null })).toThrow(
      'label must be a function',
    );
    expect(() => compile({ accessor: () => [], children: <div /> })).toThrow('requires a declaration scope function');
  });
});
