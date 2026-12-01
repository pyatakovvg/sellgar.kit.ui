import type { SubrowEntry } from './subrow-entry';
import type { SubrowLayout } from './subrow-layout';
import type { SubrowHeightConstraint } from './subrow-height-constraint';

interface CellHeight {
  readonly entry: SubrowEntry;
  readonly width: number;
  height?: number;
}

interface RangeHeight {
  readonly rowStart: number;
  readonly rowSpan: number;
  readonly cells: Map<string, number>;
  height: number;
}

interface RootHeights {
  readonly layout: SubrowLayout;
  readonly epoch: number;
  readonly widths: ReadonlyMap<string, number>;
  readonly cells: Map<string, CellHeight>;
  readonly ranges: Map<string, RangeHeight>;
  constraints: readonly SubrowHeightConstraint[];
  dirty: boolean;
}

interface MeasurementContext {
  readonly epoch: number;
  readonly widths: ReadonlyMap<string, number>;
}

const EMPTY: readonly SubrowHeightConstraint[] = [];
const rangeKey = (entry: SubrowEntry): string => `${entry.rowStart}:${entry.rowSpan}`;
const sameWidths = (before: ReadonlyMap<string, number>, after: ReadonlyMap<string, number>): boolean =>
  before.size === after.size && [...before].every(([id, width]) => after.get(id) === width);
const maximumHeight = (heights: Iterable<number>): number => {
  let maximum = 0;
  for (const height of heights) maximum = Math.max(maximum, height);
  return maximum;
};

/** Retains measured natural content across horizontal unmounts, never across stale width/content epochs. */
export class SubrowHeightConstraints {
  private readonly roots = new Map<string, RootHeights>();

  configure(layout: SubrowLayout, context: MeasurementContext): boolean {
    const previous = this.roots.get(layout.rootId);
    if (previous?.layout === layout && previous.epoch === context.epoch && sameWidths(previous.widths, context.widths))
      return false;

    const cells = new Map<string, CellHeight>();
    const root: RootHeights = {
      layout,
      epoch: context.epoch,
      widths: new Map(context.widths),
      cells,
      ranges: new Map(),
      constraints: this.get(layout.rootId),
      dirty: false,
    };
    for (const [columnId, entries] of layout.entriesByColumn) {
      const width = context.widths.get(columnId);
      if (width === undefined || !Number.isFinite(width) || width < 0) continue;
      for (const entry of entries) {
        const old = previous?.cells.get(entry.cellId);
        const height =
          previous?.epoch === context.epoch && old?.width === width && old.entry.item === entry.item
            ? old.height
            : undefined;
        cells.set(entry.cellId, { entry, width, height });
        if (height !== undefined) this.range(root, entry).cells.set(entry.cellId, height);
      }
    }
    for (const range of root.ranges.values()) range.height = maximumHeight(range.cells.values());
    this.roots.set(layout.rootId, root);
    return this.publish(root);
  }

  measure(rootId: string, cellId: string, height: number, epoch: number): boolean {
    const root = this.roots.get(rootId);
    const cell = root?.cells.get(cellId);
    if (!root || !cell || root.epoch !== epoch || !Number.isFinite(height) || height < 0 || cell.height === height)
      return false;

    cell.height = height;
    const range = this.range(root, cell.entry);
    range.cells.set(cellId, height);
    const maximum = maximumHeight(range.cells.values());
    if (range.height === maximum) return false;
    range.height = maximum;
    root.dirty = true;
    return true;
  }

  get(rootId: string): readonly SubrowHeightConstraint[] {
    const root = this.roots.get(rootId);
    if (root?.dirty) this.publish(root);
    return root?.constraints ?? EMPTY;
  }

  retain(rootIds: ReadonlySet<string>): void {
    for (const id of this.roots.keys()) if (!rootIds.has(id)) this.roots.delete(id);
  }

  private range(root: RootHeights, entry: SubrowEntry): RangeHeight {
    const key = rangeKey(entry);
    let range = root.ranges.get(key);
    if (!range) {
      range = { rowStart: entry.rowStart, rowSpan: entry.rowSpan, cells: new Map(), height: -1 };
      root.ranges.set(key, range);
    }
    return range;
  }

  private publish(root: RootHeights): boolean {
    root.dirty = false;
    const constraints = [...root.ranges.values()]
      .map(({ rowStart, rowSpan, height }) => ({ rowStart, rowSpan, height }))
      .sort((a, b) => a.rowStart - b.rowStart || a.rowSpan - b.rowSpan);
    if (
      constraints.length === root.constraints.length &&
      constraints.every(
        (constraint, index) =>
          constraint.rowStart === root.constraints[index].rowStart &&
          constraint.rowSpan === root.constraints[index].rowSpan &&
          constraint.height === root.constraints[index].height,
      )
    )
      return false;
    root.constraints = constraints;
    return true;
  }
}
