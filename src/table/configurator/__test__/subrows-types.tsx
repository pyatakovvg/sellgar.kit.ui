import React from 'react';
import { expectTypeOf } from 'vitest';

import { compileTableConfiguration } from '../serializer/compile-configuration';
import { Subrows } from '../subrows/subrows';

import type { TableCellRenderScope } from '../types';

interface RecordItem {
  amount: number;
}

interface Variant {
  title: string;
  records: readonly RecordItem[];
}

interface Product {
  name: string;
  variants: readonly Variant[];
}

const products: readonly Product[] = [];

// Type-only fixture: declaration inference is checked without executing callbacks.
const verifySubrowTypes = () => {
  compileTableConfiguration({
    data: { nodes: products },
    children: ({ Column, Subrows }) => (
      <>
        <Column>
          {({ Cell }) => (
            <Cell
              render={(scope) => {
                expectTypeOf(scope).toEqualTypeOf<TableCellRenderScope<Product>>();
                // @ts-expect-error Root cells do not expose a child item.
                scope.item;
                return scope.row.name;
              }}
            />
          )}
        </Column>
        <Subrows
          accessor={(product) => {
            expectTypeOf(product).toEqualTypeOf<Product>();
            return product.variants;
          }}
          label={(variant) => {
            expectTypeOf(variant).toEqualTypeOf<Variant>();
            // @ts-expect-error Labels cannot change the item type inferred from accessor.
            variant.amount;
            return variant.title;
          }}
        >
          {({ Column, Subrows }) => (
            <>
              <Column>
                {({ Cell }) => (
                  <Cell
                    render={({ item, itemIndex, root, sourceId, cellId }) => {
                      expectTypeOf(item).toEqualTypeOf<Variant>();
                      expectTypeOf(itemIndex).toEqualTypeOf<number>();
                      expectTypeOf(root).toEqualTypeOf<TableCellRenderScope<Product>>();
                      expectTypeOf(sourceId).toEqualTypeOf<string>();
                      expectTypeOf(cellId).toEqualTypeOf<string>();
                      // @ts-expect-error Variant cells cannot use record-only fields.
                      item.amount;
                      return item.title;
                    }}
                  />
                )}
              </Column>
              <Subrows
                accessor={(variant): readonly RecordItem[] | null | undefined => {
                  expectTypeOf(variant).toEqualTypeOf<Variant>();
                  return variant.records;
                }}
                label={(record) => {
                  expectTypeOf(record).toEqualTypeOf<RecordItem>();
                  return String(record.amount);
                }}
              >
                {({ Column }) => (
                  <Column>
                    {({ Cell }) => (
                      <Cell
                        render={({ item, root }) => {
                          expectTypeOf(item).toEqualTypeOf<RecordItem>();
                          expectTypeOf(root.row).toEqualTypeOf<Product>();
                          // @ts-expect-error Record cells cannot use variant-only fields.
                          item.title;
                          return item.amount;
                        }}
                      />
                    )}
                  </Column>
                )}
              </Subrows>
            </>
          )}
        </Subrows>
      </>
    ),
  });

  compileTableConfiguration({
    data: { nodes: products },
    children: ({ Subrows }) => (
      // @ts-expect-error Collections must contain objects rather than scalar values.
      <Subrows accessor={(row) => [row.name]}>{() => null}</Subrows>
    ),
  });

  const variants = (product: Product) => product.variants;
  compileTableConfiguration({
    data: { nodes: products },
    children: ({ Subrows }) => (
      <Subrows
        label={(variant) => {
          expectTypeOf(variant).toEqualTypeOf<Variant>();
          return variant.title;
        }}
        accessor={variants}
      >
        {() => null}
      </Subrows>
    ),
  });

  compileTableConfiguration({
    data: { nodes: products },
    children: ({ Subrows }) => (
      // @ts-expect-error Labels must return strings rather than rendered elements.
      <Subrows accessor={(row) => row.variants} label={(variant) => <span>{variant.title}</span>}>
        {() => null}
      </Subrows>
    ),
  });

  compileTableConfiguration({
    data: { nodes: products },
    children: ({ Subrows }) => (
      <Subrows accessor={(row) => row.variants}>
        {(scope) => {
          // @ts-expect-error Empty declarations belong to the root scope.
          scope.Empty;
          // @ts-expect-error Expanded content belongs to the root row, not a subrow.
          scope.Expand;
          return null;
        }}
      </Subrows>
    ),
  });

  return (
    <Subrows<Product, Product, Variant> accessor={(row) => row.variants}>
      {({ Column }) => (
        <Column>
          {({ Cell }) => (
            <Cell
              render={({ item, root }) => {
                expectTypeOf(item).toEqualTypeOf<Variant>();
                expectTypeOf(root.row).toEqualTypeOf<Product>();
                return item.title;
              }}
            />
          )}
        </Column>
      )}
    </Subrows>
  );
};

void verifySubrowTypes;
