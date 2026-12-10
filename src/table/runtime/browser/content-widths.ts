import { createMeasurementContent } from './measurement-content';

/** Measures only mounted content; no React renderers or off-screen rows are executed. */
export class ContentWidths {
  private root?: HTMLElement;
  private probe?: HTMLDivElement;
  private measurementDocument?: Document;
  private resizeObserver?: ResizeObserver;
  private readonly sources = new Map<HTMLElement, { columnId: string; rowId?: string }>();
  private readonly dirty = new Set<HTMLElement>();
  private readonly lastWidths = new WeakMap<HTMLElement, { columnId: string; rowId?: string; width: number }>();
  private epoch = -1;

  constructor(
    private readonly schedule: () => void,
    private readonly invalidateColumns?: (ids: readonly string[]) => void,
  ) {}

  attach(root: HTMLElement): () => void {
    this.root = root;
    this.measurementDocument = root.ownerDocument.implementation.createHTMLDocument();
    const probe = document.createElement('div');
    probe.setAttribute('data-table-content-probe', 'true');
    probe.setAttribute('aria-hidden', 'true');
    probe.inert = true;
    Object.assign(probe.style, {
      position: 'absolute',
      visibility: 'hidden',
      pointerEvents: 'none',
      width: '0',
      height: '0',
      overflow: 'hidden',
      contain: 'strict',
    });
    root.append(probe);
    this.probe = probe;
    this.resizeObserver = new ResizeObserver((entries) => {
      entries.forEach(({ target }) => this.dirty.add(target as HTMLElement));
      this.schedule();
    });
    this.sources.forEach((_, element) => this.resizeObserver!.observe(element));
    const invalidate = () => {
      this.sources.forEach((_, element) => this.dirty.add(element));
      this.schedule();
    };
    const markTarget = (target: Node): boolean => {
      if (probe.contains(target)) return false;
      let element = target instanceof Element ? target : target.parentElement;
      if (element?.closest('[data-table="geometry"]') !== root) return false;
      let changed = false;
      while (element && element !== root) {
        if (element instanceof HTMLElement && this.sources.has(element)) {
          this.dirty.add(element);
          changed = true;
        }
        element = element.parentElement;
      }
      return changed;
    };
    const mutations = new MutationObserver((entries) => {
      let changed = false;
      for (const { target } of entries) if (markTarget(target)) changed = true;
      if (changed) this.schedule();
    });
    mutations.observe(root, { subtree: true, childList: true, characterData: true });
    const loaded = (event: Event) => {
      if (event.target instanceof Node && markTarget(event.target)) this.schedule();
    };
    root.addEventListener('load', loaded, true);
    document.fonts?.addEventListener('loadingdone', invalidate);
    invalidate();
    return () => {
      mutations.disconnect();
      this.resizeObserver?.disconnect();
      root.removeEventListener('load', loaded, true);
      document.fonts?.removeEventListener('loadingdone', invalidate);
      probe.remove();
      this.root = undefined;
      this.probe = undefined;
      this.measurementDocument = undefined;
      this.resizeObserver = undefined;
    };
  }

  observe(element: HTMLElement, columnId: string, rowId?: string, watchRootAttributes = true): () => void {
    this.sources.set(element, { columnId, rowId });
    this.dirty.add(element);
    this.resizeObserver?.observe(element);
    const attributes = new MutationObserver((entries) => {
      if (
        !entries.some(
          (entry) =>
            (watchRootAttributes || entry.target !== element) &&
            entry.target instanceof Element &&
            entry.target.closest('[data-table="geometry"]') === this.root,
        )
      )
        return;
      this.dirty.add(element);
      this.schedule();
    });
    attributes.observe(element, {
      subtree: true,
      attributes: true,
    });
    this.schedule();
    return () => {
      attributes.disconnect();
      this.resizeObserver?.unobserve(element);
      this.sources.delete(element);
      this.dirty.delete(element);
    };
  }

  measure(
    epoch: number,
    scale: number,
    columns: ReadonlySet<string>,
  ): { columnId: string; width: number; rowId?: string }[] {
    const probe = this.probe;
    if (!probe || !this.root || !this.measurementDocument) return [];
    if (this.epoch !== epoch) {
      this.epoch = epoch;
      this.sources.forEach((_, element) => this.dirty.add(element));
    }
    const clones: { element: HTMLElement; source: HTMLElement; columnId: string; rowId?: string }[] = [];
    for (const source of this.dirty) {
      const metadata = this.sources.get(source);
      const columnId = metadata?.columnId;
      if (
        !columnId ||
        !columns.has(columnId) ||
        !source.isConnected ||
        source.closest('[data-table="geometry"]') !== this.root
      )
        continue;
      const element = createMeasurementContent(source, this.measurementDocument);
      element.removeAttribute('data-table-measurement');
      element.querySelectorAll('[data-resize-column]').forEach((control) => control.parentElement?.remove());
      const style = getComputedStyle(source);
      // Cell content loses its row/role ancestry in the clone probe. Preserve its
      // actual insets; the outer measurement Header uses service padding:0,
      // so its clone intentionally restores the normal Header CSS instead.
      if (!source.hasAttribute('data-table-measurement')) {
        element.style.paddingTop = style.paddingTop;
        element.style.paddingRight = style.paddingRight;
        element.style.paddingBottom = style.paddingBottom;
        element.style.paddingLeft = style.paddingLeft;
      }
      Object.assign(element.style, {
        position: 'static',
        transform: 'none',
        width: 'max-content',
        minWidth: '0',
        maxWidth: 'none',
        height: 'auto',
        maxHeight: 'none',
        flex: 'none',
        gridColumn: 'auto',
        font: style.font,
        letterSpacing: style.letterSpacing,
        textTransform: style.textTransform,
      });
      probe.append(element);
      clones.push({ element, source, columnId, rowId: metadata?.rowId });
    }
    this.dirty.clear();
    const invalidated = new Set<string>();
    let result: { columnId: string; width: number; rowId?: string }[];
    try {
      result = clones.map(({ element, source, columnId, rowId }) => {
        const width = element.getBoundingClientRect().width / scale;
        const cached = this.lastWidths.get(source);
        const previous = cached?.columnId === columnId && cached.rowId === rowId ? cached.width : undefined;
        if (previous !== undefined && Math.abs(previous - width) > 1e-7) invalidated.add(columnId);
        this.lastWidths.set(source, { columnId, rowId, width });
        return { columnId, rowId, width };
      });
    } finally {
      probe.replaceChildren();
    }
    // Publishing while clones exist would let the presentation adapter style them.
    if (invalidated.size) this.invalidateColumns?.([...invalidated]);
    return result;
  }
}
