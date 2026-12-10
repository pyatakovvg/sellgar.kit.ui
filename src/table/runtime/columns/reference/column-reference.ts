const COLUMN_REFERENCE = Symbol('TableColumnRef');

/** Opaque table-owned reference. Create it with useColumnRef. */
export interface TableColumnRef {
  readonly [COLUMN_REFERENCE]: ColumnReference;
}

export interface ColumnReferenceBinding {
  readonly columnId: string;
  readonly columnRef?: TableColumnRef;
  readonly inherit?: TableColumnRef | readonly TableColumnRef[];
}

class ColumnReference {
  private owner?: object;
  private width = 0;
  private readonly listeners = new Set<() => void>();

  read(): number {
    return this.width;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  write(owner: object, width: number): boolean {
    this.owner = owner;
    if (this.width === width) return false;
    this.width = width;
    return true;
  }

  release(owner: object): boolean {
    if (this.owner !== owner) return false;
    this.owner = undefined;
    if (this.width === 0) return false;
    this.width = 0;
    return true;
  }

  notify(): void {
    this.listeners.forEach((listener) => listener());
  }
}

export const createColumnRef = (): TableColumnRef => ({ [COLUMN_REFERENCE]: new ColumnReference() });

export const columnReference = (ref: TableColumnRef): ColumnReference => ref[COLUMN_REFERENCE];
