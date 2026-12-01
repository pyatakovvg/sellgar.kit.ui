import type { TableSubrowsSchema } from '../../configurator/subrows/subrows-schema';
import type { SubrowEntry } from './subrow-entry';
import type { SubrowLayout } from './subrow-layout';

interface Frame {
  readonly item: object;
  readonly itemIndex: number;
  readonly sourceId: string;
  readonly columnIds: readonly string[];
  readonly schema?: TableSubrowsSchema;
  readonly label?: string;
  rowStart?: number;
}

const sameEntries = (before: readonly SubrowEntry[], after: readonly SubrowEntry[]): boolean =>
  before.length === after.length &&
  before.every(
    (entry, index) =>
      entry.cellId === after[index].cellId &&
      entry.sourceId === after[index].sourceId &&
      entry.rowStart === after[index].rowStart &&
      entry.rowSpan === after[index].rowSpan &&
      entry.itemIndex === after[index].itemIndex &&
      entry.item === after[index].item &&
      entry.label === after[index].label,
  );

/** Projects only requested roots. Accessors are reread even when their parent object is unchanged. */
export class SubrowLayouts {
  private schema?: TableSubrowsSchema;
  private rootColumns: readonly string[] = [];
  private readonly identities = new WeakMap<object, number>();
  private sequence = 0;
  private readonly layouts = new Map<string, SubrowLayout>();

  configure(schema: TableSubrowsSchema, rootColumnIds: readonly string[]): void {
    this.schema = schema;
    this.rootColumns = rootColumnIds;
  }

  prepare(rootId: string, item: object): SubrowLayout {
    if (!this.schema) throw new Error('Configure subrows before preparing a layout.');

    const columns = new Map<string, SubrowEntry[]>();
    for (const columnId of this.rootColumns) columns.set(columnId, []);
    for (let schema: TableSubrowsSchema | undefined = this.schema; schema; schema = schema.subrows)
      for (const columnId of schema.columnIds) columns.set(columnId, []);

    const stack: Frame[] = [{ item, itemIndex: 0, sourceId: rootId, columnIds: this.rootColumns, schema: this.schema }];
    let cursor = 1;
    while (stack.length) {
      const frame = stack.pop()!;
      if (frame.rowStart !== undefined) {
        for (const columnId of frame.columnIds)
          columns.get(columnId)!.push({
            cellId: JSON.stringify([frame.sourceId, columnId]),
            sourceId: frame.sourceId,
            rowStart: frame.rowStart,
            rowSpan: cursor - frame.rowStart,
            itemIndex: frame.itemIndex,
            item: frame.item,
            label: frame.label,
          });
        continue;
      }

      frame.rowStart = cursor;
      stack.push(frame);
      const children = frame.schema?.accessor(frame.item) ?? [];
      if (!Array.isArray(children))
        throw new TypeError('Table subrows accessor must return an array, null or undefined.');
      if (!children.length) {
        cursor++;
        continue;
      }

      const occurrences = new Map<object, number>();
      const childFrames = children.map((child: object, itemIndex: number): Frame => {
        if (typeof child !== 'object' || child === null)
          throw new TypeError('Table subrows items must be non-null objects.');
        const occurrence = occurrences.get(child) ?? 0;
        occurrences.set(child, occurrence + 1);
        let identity = this.identities.get(child);
        if (identity === undefined) {
          identity = ++this.sequence;
          this.identities.set(child, identity);
        }
        const schema = frame.schema!;
        const label = [frame.label, schema.label?.(child)?.trim()].filter(Boolean).join(', ') || undefined;
        return {
          item: child,
          itemIndex,
          sourceId: `${frame.sourceId}/${encodeURIComponent(schema.groupId)}:${identity}:${occurrence}`,
          columnIds: schema.columnIds,
          schema: schema.subrows,
          label,
        };
      });
      for (let index = childFrames.length - 1; index >= 0; index--) stack.push(childFrames[index]);
    }

    const previous = this.layouts.get(rootId);
    const entriesByColumn = new Map<string, readonly SubrowEntry[]>();
    let unchanged = previous?.lineCount === cursor - 1 && previous.entriesByColumn.size === columns.size;
    for (const [columnId, entries] of columns) {
      const existing = previous?.entriesByColumn.get(columnId);
      const retained = existing && sameEntries(existing, entries) ? existing : entries;
      entriesByColumn.set(columnId, retained);
      if (retained !== existing) unchanged = false;
    }
    if (unchanged) return previous!;

    const layout = { rootId, lineCount: cursor - 1, entriesByColumn };
    this.layouts.set(rootId, layout);
    return layout;
  }

  retain(rootIds: ReadonlySet<string>): void {
    for (const id of this.layouts.keys()) if (!rootIds.has(id)) this.layouts.delete(id);
  }
}
