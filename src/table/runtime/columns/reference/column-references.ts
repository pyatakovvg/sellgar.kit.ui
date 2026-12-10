import { columnReference } from './column-reference';

import type { TableRuntime } from '../../table-runtime';
import type { ColumnReferenceBinding, TableColumnRef } from './column-reference';

/** Connects column identities and final widths without React or DOM subscriptions. */
export class ColumnReferences {
  private readonly sources = new Map<TableColumnRef, string>();
  private readonly inherited = new Map<string, readonly TableColumnRef[]>();
  private readonly subscriptions = new Map<TableColumnRef, () => void>();
  private connected = false;

  constructor(private readonly runtime: TableRuntime) {}

  attach(): () => void {
    this.connected = true;
    const release = this.runtime.subscribe(() => this.publish());
    this.observe();
    this.apply();
    this.publish();

    return () => {
      this.connected = false;
      release();
      this.subscriptions.forEach((unsubscribe) => unsubscribe());
      this.subscriptions.clear();
      const released = [...this.sources.keys()].filter((ref) => columnReference(ref).release(this));
      released.forEach((ref) => columnReference(ref).notify());
    };
  }

  configure(columns: readonly ColumnReferenceBinding[]): void {
    const previous = new Set(this.sources.keys());
    this.sources.clear();
    this.inherited.clear();
    for (const column of columns) {
      if (column.columnRef) this.sources.set(column.columnRef, column.columnId);
      if (column.inherit !== undefined) {
        this.inherited.set(
          column.columnId,
          Array.isArray(column.inherit) ? column.inherit : [column.inherit as TableColumnRef],
        );
      }
    }
    const released = [...previous].filter((ref) => !this.sources.has(ref) && columnReference(ref).release(this));
    this.observe();
    this.apply();
    this.publish();
    released.forEach((ref) => columnReference(ref).notify());
  }

  private observe(): void {
    const refs = new Set([...this.inherited.values()].flat());
    for (const [ref, release] of this.subscriptions) {
      if (this.connected && refs.has(ref)) continue;
      release();
      this.subscriptions.delete(ref);
    }
    if (!this.connected) return;
    for (const ref of refs) {
      if (!this.subscriptions.has(ref))
        this.subscriptions.set(
          ref,
          columnReference(ref).subscribe(() => this.apply()),
        );
    }
  }

  private apply(): void {
    if (!this.connected) return;
    this.runtime.setInheritedWidths(
      new Map(
        [...this.inherited].map(([id, refs]) => [id, refs.reduce((sum, ref) => sum + columnReference(ref).read(), 0)]),
      ),
    );
  }

  private publish(): void {
    if (!this.connected) return;
    // Store all values before notifying: a group always reads one coherent layout.
    const changed = [...this.sources].filter(([ref, id]) =>
      columnReference(ref).write(this, this.runtime.getColumnWidth(id) ?? 0),
    );
    changed.forEach(([ref]) => columnReference(ref).notify());
  }
}
