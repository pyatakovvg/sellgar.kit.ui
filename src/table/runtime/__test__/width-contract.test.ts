import { describe, expect, it } from 'vitest';

import { TABLE_COMPENSATOR_COLUMN_ID, TABLE_MIN_COLUMN_WIDTH } from '../../core/column';
import { createGeometryColumns } from '../../core/layout/create-columns';
import { validateTableColumns } from '../../core/validate-columns';
import { TableRuntime } from '../table-runtime';

import type { TableColumnDefinition } from '../../core/column';

const OPTIONS = { rowHeight: 40, minRowHeight: 40, overscan: 0, virtual: false, sticky: true };
const viewport = (width = 600) => ({
  container: width,
  width,
  height: 300,
  scroll: 0,
  left: 0,
  top: 0,
  screenLeft: 0,
  scale: 1,
});
const configure = (runtime: TableRuntime, definitions: TableColumnDefinition[]) => {
  validateTableColumns(definitions);
  runtime.configure(createGeometryColumns(definitions), ['row'], [], OPTIONS);
};
const measure = (runtime: TableRuntime, widths: Record<string, number> = {}) => {
  const snapshot = runtime.getSnapshot();
  runtime.commitContentWidths(
    [...runtime.contentColumnIds()].flatMap((columnId) => [
      { columnId, width: widths[columnId] ?? 160 },
      ...snapshot.rows
        .filter((row) => row.measurementEligible)
        .map((row) => ({ columnId, rowId: row.id, width: widths[columnId] ?? 160 })),
    ]),
    snapshot.contentEpoch,
  );
};
const setup = (definitions: TableColumnDefinition[], width = 600) => {
  const runtime = new TableRuntime();
  configure(runtime, definitions);
  runtime.updateViewport(viewport(width));
  measure(runtime);
  return runtime;
};
const definitions = (subject: Partial<TableColumnDefinition> = {}): TableColumnDefinition[] => [
  { columnId: 'subject', sourceIndex: 0, resizable: true, ...subject },
  { columnId: 'fixed', sourceIndex: 1, width: 100 },
  { columnId: 'fill', sourceIndex: 2 },
];
const resizeTo = (runtime: TableRuntime, width: number, side?: 'left' | 'right') => {
  const before = runtime.getColumnWidth('subject')!;
  expect(
    side
      ? runtime.beginPinResize('subject', 0, side === 'right' ? 'left' : 'right')
      : runtime.beginResize('subject', 0),
  ).toBe(true);
  runtime.moveResize((width - before) * (side === 'right' ? -1 : 1));
  runtime.finishResize();
};

const combinations = Array.from({ length: 8 }, (_, mask) =>
  (['center', 'left', 'right'] as const).flatMap((region) =>
    [false, true].map((resizable) => ({
      mask,
      region,
      resizable,
      sizes: {
        ...(mask & 1 ? { width: 200 } : {}),
        ...(mask & 2 ? { minWidth: 100 } : {}),
        ...(mask & 4 ? { maxWidth: 250 } : {}),
      },
    })),
  ),
).flat();

describe('Public width contract: all 48 size/pin/resize combinations', () => {
  it.each(combinations)('mask=$mask, region=$region, resizable=$resizable', ({ region, resizable, sizes }) => {
    const side = region === 'center' ? undefined : region;
    const schema = definitions({ ...sizes, resizable, pinLeft: side === 'left', pinRight: side === 'right' });
    const runtime = setup(schema);
    const minimum = sizes.minWidth ?? TABLE_MIN_COLUMN_WIDTH;
    const initial = runtime.getColumnWidth('subject')!;
    expect(runtime.getSnapshot().error).toBeUndefined();
    expect(initial).toBeGreaterThanOrEqual(sizes.width ?? 160);
    expect(initial).toBeLessThanOrEqual(sizes.maxWidth ?? Infinity);
    if (sizes.width !== undefined) expect(initial).toBe(sizes.width);
    if (side) expect(runtime.getSnapshot().pinning?.status).toBe('active');
    if (!resizable) {
      expect(
        side
          ? runtime.beginPinResize('subject', 0, side === 'right' ? 'left' : 'right')
          : runtime.beginResize('subject', 0),
      ).toBe(false);
      expect(runtime.resetColumnWidth('subject')).toBe(false);
      return;
    }

    resizeTo(runtime, -10000, side);
    expect(runtime.getColumnWidth('subject')).toBe(minimum);
    runtime.updateViewport(viewport(800));
    configure(runtime, schema);
    measure(runtime, { subject: 500 });
    expect(runtime.getColumnWidth('subject')).toBe(minimum);
    expect(runtime.getSnapshot().total).toBeGreaterThanOrEqual(800);
    expect(runtime.resetColumnWidth('subject')).toBe(true);
    expect(runtime.getColumnWidth('subject')).toBeGreaterThan(minimum);
    expect(runtime.getColumnWidth('subject')).toBeLessThanOrEqual(sizes.maxWidth ?? Infinity);
  });
});

describe('Current declarations and manual widths', () => {
  it.each([undefined, 200])('clamps a retained manual width to changed bounds for width=%s', (width) => {
    const runtime = setup(definitions({ width }));
    resizeTo(runtime, 120);
    configure(runtime, definitions({ width, minWidth: 150 }));
    expect(runtime.getColumnWidth('subject')).toBe(150);
    configure(runtime, definitions({ width, maxWidth: 100 }));
    expect(runtime.getColumnWidth('subject')).toBe(100);
    configure(runtime, definitions({ width }));
    expect(runtime.getColumnWidth('subject')).toBe(100);
  });

  it('recalculates an unmodified fixed width when a temporary bound is relaxed', () => {
    const runtime = setup(definitions({ width: 200, maxWidth: 100 }));
    expect(runtime.getColumnWidth('subject')).toBe(100);
    configure(runtime, definitions({ width: 200 }));
    expect(runtime.getColumnWidth('subject')).toBe(200);
  });

  it('retains a real manual choice after a bound coincides with the declared width', () => {
    const runtime = setup(definitions({ width: 100 }));
    resizeTo(runtime, 80);
    configure(runtime, definitions({ width: 100, minWidth: 150 }));
    expect(runtime.getColumnWidth('subject')).toBe(150);
    configure(runtime, definitions({ width: 100 }));
    expect(runtime.getColumnWidth('subject')).toBe(150);
    runtime.resetColumnWidth('subject');
    expect(runtime.getColumnWidth('subject')).toBe(100);
    configure(runtime, definitions({ width: 100, maxWidth: 80 }));
    expect(runtime.getColumnWidth('subject')).toBe(80);
    configure(runtime, definitions({ width: 100 }));
    expect(runtime.getColumnWidth('subject')).toBe(100);
  });

  it('distinguishes a changed width from a normalized width changed only by bounds', () => {
    const runtime = setup(definitions({ width: 200, maxWidth: 150 }));
    resizeTo(runtime, 100);
    configure(runtime, definitions({ width: 220, maxWidth: 150 }));
    expect(runtime.getColumnWidth('subject')).toBe(150);
    expect(runtime.resetColumnWidth('subject')).toBe(true);
    expect(runtime.getColumnWidth('subject')).toBe(150);
  });

  it.each(['left', 'right'] as const)('reinitializes width when entering/leaving %s pin', (side) => {
    const center = definitions({ width: 200 });
    const pinned = definitions({ width: 200, pinLeft: side === 'left', pinRight: side === 'right' });
    const runtime = setup(center);
    resizeTo(runtime, 900);
    configure(runtime, pinned);
    expect(runtime.getColumnWidth('subject')).toBe(200);
    resizeTo(runtime, 250, side);
    configure(runtime, center);
    expect(runtime.getColumnWidth('subject')).toBe(200);
  });

  it('keeps manual widths while a different column disappears and returns', () => {
    const schema = definitions();
    const runtime = setup(schema);
    resizeTo(runtime, 100);
    configure(
      runtime,
      schema.filter((column) => column.columnId !== 'fixed'),
    );
    expect(runtime.getColumnWidth('subject')).toBe(100);
    configure(runtime, schema);
    expect(runtime.getColumnWidth('subject')).toBe(100);
  });

  it('fills space with the internal zero-minimum compensator after all auto columns are resized', () => {
    const schema = [{ columnId: 'subject', sourceIndex: 0, resizable: true }];
    const runtime = setup(schema);
    resizeTo(runtime, 40);
    expect(runtime.getColumnWidth('subject')).toBe(40);
    expect(runtime.getColumnWidth(TABLE_COMPENSATOR_COLUMN_ID)).toBe(560);
    runtime.updateViewport(viewport(20));
    expect(runtime.getColumnWidth('subject')).toBe(40);
    expect(runtime.getColumnWidth(TABLE_COMPENSATOR_COLUMN_ID)).toBe(0);
    expect(runtime.getSnapshot().total).toBe(40);
  });

  it('allows automatic compensation when the neighboring auto has resizable disabled', () => {
    const schema = definitions({ width: 200 });
    const runtime = setup(schema);
    const before = runtime.getColumnWidth('fill')!;
    resizeTo(runtime, 300);
    expect(runtime.getColumnWidth('fill')).toBeLessThan(before);
    expect(runtime.getColumnWidth('fill')).toBeGreaterThanOrEqual(40);
  });

  it('keeps a compensated auto elastic above its measured content minimum across repeated neighbor resizes', () => {
    const runtime = setup(definitions({ width: 200 }));
    resizeTo(runtime, 350);
    expect(runtime.getColumnWidth('fill')).toBe(160);
    expect(runtime.getSnapshot().total).toBe(610);
    expect(runtime.getSnapshot().minimumWidth).toBe(610);
    resizeTo(runtime, 400);
    expect(runtime.getColumnWidth('fill')).toBe(160);
    expect(runtime.getSnapshot().total).toBe(660);
    expect(runtime.getSnapshot().minimumWidth).toBe(660);
    runtime.updateViewport(viewport(800));
    expect(runtime.getColumnWidth('fill')).toBe(300);
    expect(runtime.getColumnWidth('subject')).toBe(400);
  });

  it('distributes the initial pin excess over their minima and resets to the current declaration', () => {
    const schema: TableColumnDefinition[] = [
      { columnId: 'subject', sourceIndex: 0, width: 400, minWidth: 100, pinLeft: true, resizable: true },
      { columnId: 'other', sourceIndex: 1, width: 200, minWidth: 100, pinRight: true, resizable: true },
      { columnId: 'fill', sourceIndex: 2 },
    ];
    const runtime = setup(schema, 450);
    expect(runtime.getColumnWidth('subject')).toBe(250);
    expect(runtime.getColumnWidth('other')).toBe(150);
    expect(runtime.beginPinResize('other', 0, 'left')).toBe(true);
    runtime.moveResize(50);
    runtime.finishResize();
    resizeTo(runtime, 150, 'left');
    expect(runtime.resetColumnWidth('subject')).toBe(true);
    expect(runtime.getColumnWidth('subject')).toBe(300);
    expect(runtime.getColumnWidth('other')).toBe(100);
  });

  it('suspends all pins when retained widths no longer fit, then restores them', () => {
    const runtime = setup(definitions({ width: 200, pinLeft: true }));
    runtime.updateViewport(viewport(220));
    expect(runtime.getSnapshot().pinning?.status).toBe('suspended');
    runtime.updateViewport(viewport());
    expect(runtime.getSnapshot().pinning?.status).toBe('active');
    expect(runtime.getColumnWidth('subject')).toBe(200);
  });
});

describe('Public dimension validation', () => {
  it.each(['width', 'minWidth', 'maxWidth'] as const)('rejects every supplied %s below 40', (name) => {
    for (const value of [0, 24, 39.999, -1, NaN, Infinity]) {
      expect(() => validateTableColumns(definitions({ [name]: value }))).toThrow(name);
    }
    expect(() => validateTableColumns(definitions({ [name]: 40 }))).not.toThrow();
    expect(() => validateTableColumns(definitions({ [name]: 40.5 }))).not.toThrow();
  });

  it.each([
    { width: 80, minWidth: 100, expected: 100 },
    { width: 300, maxWidth: 200, expected: 200 },
    { width: 80, minWidth: 100, maxWidth: 120, expected: 100 },
  ])('clamps the initial declaration to current bounds: $width', ({ expected, ...sizes }) => {
    expect(setup(definitions(sizes)).getColumnWidth('subject')).toBe(expected);
  });

  it.each(['center', 'left', 'right'] as const)('keeps a locked 40-wide %s column stable', (region) => {
    const runtime = setup(
      definitions({ width: 40, minWidth: 40, maxWidth: 40, pinLeft: region === 'left', pinRight: region === 'right' }),
    );
    const side = region === 'center' ? undefined : region;
    expect(
      side
        ? runtime.beginPinResize('subject', 0, side === 'right' ? 'left' : 'right')
        : runtime.beginResize('subject', 0),
    ).toBe(false);
    runtime.moveResize(-1000);
    runtime.finishResize();
    expect(runtime.getColumnWidth('subject')).toBe(40);
    expect(runtime.getColumnGeometry('subject')).toMatchObject({ left: false, right: false });
    runtime.resetColumnWidth('subject');
    expect(runtime.getColumnWidth('subject')).toBe(40);
  });

  it('rejects reversed bounds and both pin sides', () => {
    expect(() => validateTableColumns(definitions({ minWidth: 200, maxWidth: 100 }))).toThrow('minWidth');
    expect(() => validateTableColumns(definitions({ pinLeft: true, pinRight: true }))).toThrow('both sides');
  });
});

const pinnedSources = (['fixed', 'auto'] as const).flatMap((mode) =>
  (['left', 'right'] as const).map((side) => ({ mode, side })),
);

describe('Compensation stops at measured automatic content', () => {
  const create = (mode: 'fixed' | 'auto', minimum = 40, maximum?: number) => {
    const runtime = new TableRuntime();
    const schema: TableColumnDefinition[] = [
      { columnId: 'subject', sourceIndex: 0, ...(mode === 'fixed' ? { width: 200 } : {}), resizable: true },
      { columnId: 'status', sourceIndex: 1, minWidth: minimum },
      { columnId: 'brand', sourceIndex: 2, maxWidth: maximum },
      { columnId: 'updated', sourceIndex: 3, width: 100 },
      { columnId: 'created', sourceIndex: 4, width: 100 },
    ];
    configure(runtime, schema);
    runtime.updateViewport(viewport(1100));
    const measureContent = (brand = 176.25) => {
      runtime.commitContentWidths(
        [
          { columnId: 'subject', width: 120 },
          { columnId: 'subject', rowId: 'row', width: 240 },
          { columnId: 'status', width: 112.5 },
          { columnId: 'status', rowId: 'row', width: 88 },
          { columnId: 'brand', width: 48 },
          { columnId: 'brand', rowId: 'row', width: brand },
        ],
        runtime.getSnapshot().contentEpoch,
      );
    };
    measureContent();
    return { runtime, schema, measureContent };
  };

  it.each(['fixed', 'auto'] as const)(
    'uses header and body content as the automatic limits beside a %s resize',
    (mode) => {
      const { runtime, schema } = create(mode);
      resizeTo(runtime, 611.25);
      expect(runtime.getSnapshot()).toMatchObject({ widths: [611.25, 112.5, 176.25, 100, 100], total: 1100 });
      resizeTo(runtime, 641.25);
      expect(runtime.getSnapshot()).toMatchObject({ widths: [641.25, 112.5, 176.25, 100, 100], total: 1130 });
      configure(runtime, schema);
      runtime.updateViewport(viewport(1000));
      expect(runtime.getSnapshot()).toMatchObject({ widths: [641.25, 112.5, 176.25, 100, 100], total: 1130 });
    },
  );

  it.each(['fixed', 'auto'] as const)('applies new content demand after compensation beside a %s resize', (mode) => {
    const { runtime, measureContent } = create(mode);
    resizeTo(runtime, 611.25);
    measureContent(260);
    expect(runtime.getSnapshot()).toMatchObject({ widths: [611.25, 112.5, 260, 100, 100], total: 1183.75 });
  });

  it.each(['fixed', 'auto'] as const)('combines explicit min/max with measured content beside a %s resize', (mode) => {
    const { runtime } = create(mode, 180, 140);
    resizeTo(runtime, 580);
    expect(runtime.getSnapshot()).toMatchObject({ widths: [580, 180, 140, 100, 100], total: 1100 });
    resizeTo(runtime, 600);
    expect(runtime.getSnapshot()).toMatchObject({ widths: [600, 180, 140, 100, 100], total: 1120 });
  });

  it('keeps the direct manual resize independent of its own measured content', () => {
    const { runtime, schema, measureContent } = create('auto');
    resizeTo(runtime, 40);
    configure(runtime, schema);
    measureContent(260);
    expect(runtime.getColumnWidth('subject')).toBe(40);
    expect(runtime.getColumnWidth('brand')).toBeGreaterThanOrEqual(260);
    expect(runtime.getSnapshot().total).toBe(1100);
  });
});

describe('One current pin width across suspension and reset', () => {
  it.each(pinnedSources)('preserves $mode/$side width while suspended and after another resize', ({ mode, side }) => {
    const runtime = setup(
      definitions({
        ...(mode === 'fixed' ? { width: 200 } : {}),
        pinLeft: side === 'left',
        pinRight: side === 'right',
      }),
    );
    resizeTo(runtime, 400, side);
    runtime.updateViewport(viewport(300));
    expect(runtime.getSnapshot().pinning?.status).toBe('suspended');
    expect(runtime.getColumnWidth('subject')).toBe(400);
    expect(runtime.getSnapshot().pinning?.columns.find((column) => column.id === 'subject')?.width).toBe(400);
    expect(runtime.getSnapshot().minimumWidth).toBeGreaterThanOrEqual(400);
    resizeTo(runtime, 150);
    expect(runtime.getColumnWidth('subject')).toBe(150);
    runtime.updateViewport(viewport(600));
    expect(runtime.getSnapshot().pinning?.status).toBe('active');
    expect(runtime.getColumnWidth('subject')).toBe(150);
  });

  it.each(pinnedSources)('cancels a suspended $mode/$side resize without retaining its new width', ({ mode, side }) => {
    const runtime = setup(
      definitions({
        ...(mode === 'fixed' ? { width: 200 } : {}),
        pinLeft: side === 'left',
        pinRight: side === 'right',
      }),
    );
    resizeTo(runtime, 400, side);
    runtime.updateViewport(viewport(300));
    expect(runtime.beginResize('subject', 0)).toBe(true);
    runtime.moveResize(-50);
    expect(runtime.getColumnWidth('subject')).toBe(350);
    runtime.cancelResize();
    expect(runtime.getColumnWidth('subject')).toBe(400);
    runtime.updateViewport(viewport(600));
    expect(runtime.getColumnWidth('subject')).toBe(400);
  });

  it.each(pinnedSources)('resets a suspended $mode/$side pin to its current source', ({ mode, side }) => {
    const runtime = setup(
      definitions({
        ...(mode === 'fixed' ? { width: 200 } : {}),
        pinLeft: side === 'left',
        pinRight: side === 'right',
      }),
    );
    resizeTo(runtime, 400, side);
    runtime.updateViewport(viewport(300));
    expect(runtime.resetColumnWidth('subject')).toBe(true);
    const reset = runtime.getColumnWidth('subject')!;
    expect(reset).toBe(mode === 'fixed' ? 200 : 160);
    runtime.updateViewport(viewport(600));
    expect(runtime.getColumnWidth('subject')).toBe(reset);
  });

  it.each(['fixed', 'auto'] as const)('keeps initial proportional %s pin allocations when suspended', (mode) => {
    const schema: TableColumnDefinition[] = [
      {
        columnId: 'subject',
        sourceIndex: 0,
        ...(mode === 'fixed' ? { width: 400 } : {}),
        minWidth: 100,
        pinLeft: true,
        resizable: true,
      },
      { columnId: 'other', sourceIndex: 1, width: 200, minWidth: 100, pinRight: true, resizable: true },
      { columnId: 'fixed', sourceIndex: 2, width: 100 },
    ];
    const runtime = new TableRuntime();
    configure(runtime, schema);
    runtime.updateViewport(viewport(450));
    measure(runtime, { subject: 400 });
    expect(runtime.getColumnWidth('subject')).toBe(250);
    expect(runtime.getColumnWidth('other')).toBe(150);
    const before = runtime.getSnapshot().pinning!.columns;
    expect(before.find((column) => column.id === 'subject')?.width).toBeGreaterThanOrEqual(100);
    runtime.updateViewport(viewport(200));
    expect(runtime.getSnapshot().pinning?.status).toBe('suspended');
    for (const pin of before) expect(runtime.getColumnWidth(pin.id)).toBe(pin.width);
    runtime.updateViewport(viewport(450));
    expect(runtime.getSnapshot().pinning?.columns).toEqual(before);
  });

  it.each(['center', 'left', 'right'] as const)('reset remains available for a locked fixed %s column', (side) => {
    const subject = { width: 200, pinLeft: side === 'left', pinRight: side === 'right' };
    const runtime = setup(definitions(subject));
    resizeTo(runtime, 150, side === 'center' ? undefined : side);
    configure(runtime, definitions({ ...subject, minWidth: 100, maxWidth: 100 }));
    expect(runtime.getColumnWidth('subject')).toBe(100);
    expect(runtime.resetColumnWidth('subject')).toBe(true);
    configure(runtime, definitions(subject));
    // Center reset drops manual; pin reset retains its new bounded allocation.
    expect(runtime.getColumnWidth('subject')).toBe(side === 'center' ? 200 : 100);
  });
});

describe('Suspended resize presentation stays stable until completion', () => {
  it.each(pinnedSources)('finishes a refreshed $mode/$side resize before restoring sticky pin', ({ mode, side }) => {
    const runtime = setup(
      definitions({
        ...(mode === 'fixed' ? { width: 200 } : {}),
        pinLeft: side === 'left',
        pinRight: side === 'right',
      }),
    );
    resizeTo(runtime, 400, side);
    runtime.updateViewport(viewport(300));
    expect(runtime.beginResize('subject', 0)).toBe(true);
    runtime.moveResize(-200);
    runtime.updateViewport({ ...viewport(300), available: 300, left: 20 });
    expect(runtime.getSnapshot().dragging).toBe(true);
    expect(runtime.getSnapshot().pinning?.status).toBe('suspended');
    expect(runtime.getColumnWidth('subject')).toBe(200);
    runtime.moveResize(-220);
    expect(runtime.getColumnWidth('subject')).toBe(180);
    runtime.finishResize();
    expect(runtime.getSnapshot().pinning?.status).toBe('active');
    expect(runtime.getColumnWidth('subject')).toBe(180);
  });

  it.each(pinnedSources)(
    'cancels a refreshed $mode/$side resize without activating its intermediate width',
    ({ mode, side }) => {
      const runtime = setup(
        definitions({
          ...(mode === 'fixed' ? { width: 200 } : {}),
          pinLeft: side === 'left',
          pinRight: side === 'right',
        }),
      );
      resizeTo(runtime, 400, side);
      runtime.updateViewport(viewport(300));
      expect(runtime.beginResize('subject', 0)).toBe(true);
      runtime.moveResize(-200);
      runtime.updateViewport({ ...viewport(300), available: 300, left: 20 });
      expect(runtime.getSnapshot().dragging).toBe(true);
      runtime.cancelResize();
      expect(runtime.getColumnWidth('subject')).toBe(400);
      expect(runtime.getSnapshot().pinning?.status).toBe('suspended');
      runtime.updateViewport(viewport(600));
      expect(runtime.getSnapshot().pinning?.status).toBe('active');
      expect(runtime.getColumnWidth('subject')).toBe(400);
    },
  );
});
