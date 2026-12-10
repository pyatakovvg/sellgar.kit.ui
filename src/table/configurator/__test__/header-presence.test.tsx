import React from 'react';
import { describe, expect, it } from 'vitest';

import { compileTableConfiguration } from '../serializer/compile-configuration';
import { Cell } from '../cell/cell';
import { Column } from '../column/column';
import { Head } from '../head/head';

import type { TableHeadProps } from '../types';

const data = { nodes: [{ name: 'Product', variants: [{ name: 'Variant' }] }] };

describe('Header declarations', () => {
  it('omits the header when columns declare only cells, including selection', () => {
    const configuration = compileTableConfiguration({
      data,
      select: { isUse: true, onSelect: () => undefined },
      children: (
        <>
          <Column>
            <Cell />
          </Column>
          <Column>
            <Cell />
          </Column>
        </>
      ),
    });
    expect(configuration.hasHeader).toBe(false);
    expect([...configuration.renderers.columns.values()].map((c) => c.header)).toEqual([undefined, undefined]);
  });

  it('keeps all columns and empty header slots when only the middle column declares Head', () => {
    const configuration = compileTableConfiguration({
      data,
      children: (
        <>
          <Column>
            <Cell />
          </Column>
          <Column>
            <Head label="Состояние" />
            <Cell />
          </Column>
          <Column>
            <Cell />
          </Column>
        </>
      ),
    });
    expect(configuration.hasHeader).toBe(true);
    expect(configuration.columns).toHaveLength(3);
    expect([...configuration.renderers.columns.values()].map((c) => c.header)).toEqual([
      undefined,
      'Состояние',
      undefined,
    ]);
  });

  it.each([undefined, null, false, true, '', '   ', [], [null, false], <></>])(
    'rejects an empty declared label (%s)',
    (label) => {
      expect(() =>
        compileTableConfiguration({
          data,
          children: (
            <Column>
              <Head label={label} />
              <Cell />
            </Column>
          ),
        }),
      ).toThrow('non-empty Head label');
    },
  );

  it('rejects a Head declaration without its required label', () => {
    const head = React.createElement(Head, {} as TableHeadProps);
    expect(() =>
      compileTableConfiguration({
        data,
        children: (
          <Column>
            {head}
            <Cell />
          </Column>
        ),
      }),
    ).toThrow('non-empty Head label');
  });

  it.each([
    0,
    '0',
    <span>Label</span>,
    <>
      <span>Label</span>
    </>,
  ])('accepts non-empty declarative labels', (label) => {
    expect(
      compileTableConfiguration({
        data,
        children: (
          <Column>
            <Head label={label} />
            <Cell />
          </Column>
        ),
      }).hasHeader,
    ).toBe(true);
  });

  it('includes Head declarations inside Subrows', () => {
    const configuration = compileTableConfiguration({
      data,
      children: ({ Column, Subrows }) => (
        <>
          <Column>{({ Cell }) => <Cell />}</Column>
          <Subrows accessor={(product) => product.variants}>
            {({ Column }) => (
              <Column>
                {({ Head, Cell }) => (
                  <>
                    <Head label="Вариант" />
                    <Cell render={({ item }) => item.name} />
                  </>
                )}
              </Column>
            )}
          </Subrows>
        </>
      ),
    });
    expect(configuration.hasHeader).toBe(true);
  });
});
