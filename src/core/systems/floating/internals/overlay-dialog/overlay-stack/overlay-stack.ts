export class OverlayStack {
  private readonly entries: symbol[] = [];
  private readonly listeners = new Set<() => void>();

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getSnapshot = (): symbol | null => this.entries[this.entries.length - 1] ?? null;

  register(id: symbol): () => void {
    this.entries.push(id);
    this.notify();

    return () => {
      const index = this.entries.indexOf(id);
      if (index < 0) return;
      this.entries.splice(index, 1);
      this.notify();
    };
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}
