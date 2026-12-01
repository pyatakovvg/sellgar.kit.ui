export class RowMeasurements {
  private readonly cells = new Map<string, Map<string, number>>();
  private readonly expanded = new Map<string, number>();
  private readonly lines = new Map<string, number>();

  height(rowId: string, minimum: number, subrows = false): number | undefined {
    const line = this.lines.get(rowId);
    if (subrows) return line === undefined ? undefined : Math.max(minimum, line);
    const cells = this.cells.get(rowId);
    return cells?.size ? Math.max(minimum, ...cells.values()) : undefined;
  }

  expandedHeight(rowId: string): number {
    return this.expanded.get(rowId) ?? 0;
  }

  measureExpanded(rowId: string, height: number): void {
    this.expanded.set(rowId, height);
  }

  measureLine(rowId: string, height: number, minimum: number): number {
    this.lines.set(rowId, height);
    return Math.max(minimum, height);
  }

  measure(rowId: string, columnId: string, height: number, minimum: number): number {
    let row = this.cells.get(rowId);
    if (!row) {
      row = new Map();
      this.cells.set(rowId, row);
    }
    row.set(columnId, height);
    return Math.max(minimum, ...row.values());
  }

  invalidate(rowIds?: readonly string[]): void {
    if (!rowIds) {
      this.cells.clear();
      this.lines.clear();
    } else {
      rowIds.forEach((id) => {
        this.cells.delete(id);
        this.lines.delete(id);
      });
    }
  }

  retain(ids: ReadonlySet<string>): void {
    for (const id of this.cells.keys()) if (!ids.has(id)) this.cells.delete(id);
    for (const id of this.lines.keys()) if (!ids.has(id)) this.lines.delete(id);
    for (const id of this.expanded.keys()) if (!ids.has(id)) this.expanded.delete(id);
  }
}
