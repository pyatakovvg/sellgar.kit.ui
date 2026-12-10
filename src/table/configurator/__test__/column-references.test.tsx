import React from 'react';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { Table, useColumnRef } from '@sellgar/kit/table';
import { Column, Cell, compileTableConfiguration } from '../../index';
import { createColumnRef } from '../../runtime/columns/reference/column-reference';
import { createGeometryColumns } from '../../core/layout/create-columns';

import type { TableColumnRef, TableColumnProps } from '@sellgar/kit/table';

const data = { nodes: [{ name: 'Product', variants: [{ code: 'SKU' }] }] };

describe('Column reference declarations', () => {
  it('preserves opaque links, groups and keyed identities without putting references in core geometry', () => {
    const product = createColumnRef();
    const about = createColumnRef();
    const configuration = compileTableConfiguration({
      data,
      children: (
        <>
          <Column key="product" columnRef={product}>
            <Cell />
          </Column>
          <Column key="about" columnRef={about} inherit={product}>
            <Cell />
          </Column>
          <Column key="group" inherit={[about, product]}>
            <Cell />
          </Column>
        </>
      ),
    });
    expect(configuration.columns[0]).toMatchObject({ columnId: 'key:product', columnRef: product });
    expect(configuration.columns[1].inherit).toBe(product);
    expect(configuration.columns[2].inherit).toEqual([about, product]);
    for (const geometry of createGeometryColumns(configuration.columns)) {
      expect(geometry).not.toHaveProperty('columnRef');
      expect(geometry).not.toHaveProperty('inherit');
    }
    expectTypeOf(useColumnRef).returns.toEqualTypeOf<TableColumnRef>();
  });

  it('supports source and inherited links inside Subrows at every level', () => {
    const ref = createColumnRef();
    const source = createColumnRef();
    const configuration = compileTableConfiguration({
      data,
      children: ({ Subrows }) => (
        <Subrows accessor={(product) => product.variants}>
          {({ Column }) => (
            <Column columnRef={ref} inherit={[source]}>
              {({ Cell }) => <Cell render={({ item }) => item.code} />}
            </Column>
          )}
        </Subrows>
      ),
    });
    expect(configuration.columns[0].columnRef).toBe(ref);
    expect(configuration.columns[0].inherit).toEqual([source]);
  });
});

// Compile-only public consumer: different row types and one ordinary child column.
const TypedConsumer = () => {
  const product = useColumnRef();
  const about = useColumnRef();
  return (
    <Table data={data}>
      {({ Column, Expand }) => (
        <>
          <Column columnRef={product}>{({ Cell }) => <Cell render={({ row }) => row.name} />}</Column>
          <Column columnRef={about}>{({ Cell }) => <Cell />}</Column>
          <Expand
            render={({ row }) => (
              <Table data={{ nodes: row.variants }}>
                {({ Column }) => (
                  <>
                    <Column inherit={[product, about]}>{({ Cell }) => <Cell render={({ row }) => row.code} />}</Column>
                    <Column>{({ Cell }) => <Cell render={({ row }) => row.code} />}</Column>
                  </>
                )}
              </Table>
            )}
          />
        </>
      )}
    </Table>
  );
};
void TypedConsumer;
const rejectReactRef = (reactRef: React.RefObject<null>) => {
  // @ts-expect-error A table reference is not a React ref.
  const props: TableColumnProps<object> = { columnRef: reactRef };
  return props;
};
void rejectReactRef;
