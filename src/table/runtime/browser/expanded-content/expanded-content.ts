import { createMeasurementContent } from '../measurement-content';

/** Measures one expanded slot through native intrinsic DOM sizing. */
export class ExpandedContent {
  private readonly boundaries = new Set<HTMLElement>();
  private root?: HTMLElement;
  private host?: HTMLDivElement;
  private probe?: HTMLDivElement;
  private measurementDocument?: Document;
  private resize?: ResizeObserver;
  private notify?: () => void;
  private dirty = true;
  private width = 0;
  private scale = 0;
  private cssScale = 0;
  private structureChanged = true;

  attach(root: HTMLElement, notify: () => void): () => void {
    this.root = root;
    this.measurementDocument = root.ownerDocument.implementation.createHTMLDocument();
    this.notify = notify;
    const host = document.createElement('div');
    const probe = document.createElement('div');
    host.setAttribute('data-table-expanded-probe', 'true');
    host.setAttribute('aria-hidden', 'true');
    host.inert = true;
    Object.assign(host.style, {
      position: 'absolute',
      visibility: 'hidden',
      pointerEvents: 'none',
      width: '0',
      height: '0',
      overflow: 'hidden',
      contain: 'strict',
    });
    Object.assign(probe.style, { width: 'min-content', minWidth: '0', maxWidth: 'none', display: 'flow-root' });
    host.append(probe);
    root.append(host);
    this.host = host;
    this.probe = probe;
    this.resize = new ResizeObserver(() => this.invalidate());
    const mutations = new MutationObserver((entries) => {
      if (!entries.some(({ target }) => this.owns(target))) return;
      this.structureChanged = true;
      this.invalidate();
    });
    mutations.observe(root, { subtree: true, attributes: true, childList: true, characterData: true });
    const loaded = (event: Event) => {
      if (event.target instanceof Node && this.owns(event.target)) this.invalidate();
    };
    const fonts = () => this.invalidate();
    root.addEventListener('load', loaded, true);
    document.fonts?.addEventListener('loadingdone', fonts);
    this.structureChanged = true;
    this.invalidate();

    return () => {
      mutations.disconnect();
      this.resize?.disconnect();
      root.removeEventListener('load', loaded, true);
      document.fonts?.removeEventListener('loadingdone', fonts);
      host.remove();
      this.root = undefined;
      this.host = undefined;
      this.probe = undefined;
      this.measurementDocument = undefined;
      this.resize = undefined;
      this.notify = undefined;
    };
  }

  measure(scale: number, cssScale: number): number {
    const root = this.root;
    const probe = this.probe;
    if (!root || !probe || (!this.dirty && scale === this.scale && cssScale === this.cssScale)) return this.width;
    this.dirty = false;
    this.scale = scale;
    this.cssScale = cssScale;
    if (this.structureChanged) {
      this.resize?.disconnect();
      this.resize?.observe(root);
      this.boundaries.clear();
      this.observeChildren(root);
      this.structureChanged = false;
    }
    const children = Array.from(root.childNodes).filter((node) => node !== this.host);
    probe.replaceChildren(...children.map((node) => this.clone(node)));
    try {
      const style = getComputedStyle(root);
      const insets = [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth].reduce(
        (sum, value) => sum + (Number.parseFloat(value) || 0),
        0,
      );
      this.width = probe.getBoundingClientRect().width / scale + (insets * cssScale) / scale;
    } finally {
      probe.replaceChildren();
    }
    return this.width;
  }

  private invalidate(): void {
    this.dirty = true;
    this.notify?.();
  }

  private owns(node: Node): boolean {
    if (!this.root?.contains(node) || this.host?.contains(node)) return false;
    let parent = node instanceof HTMLElement ? node : node.parentElement;
    while (parent && parent !== this.root) {
      if (parent !== node && this.boundaries.has(parent)) return false;
      parent = parent.parentElement;
    }
    return true;
  }

  private observeChildren(parent: HTMLElement): void {
    for (const child of parent.children) {
      if (!(child instanceof HTMLElement) || child === this.host) continue;
      this.resize?.observe(child);
      if (this.isContained(child)) this.boundaries.add(child);
      else this.observeChildren(child);
    }
  }

  private isContained(element: HTMLElement): boolean {
    return /(?:^|\s)(?:inline-size|size|strict)(?:\s|$)/.test(getComputedStyle(element).contain);
  }

  private clone(node: Node): Node {
    const document = this.measurementDocument!;
    return node instanceof Element ? createMeasurementContent(node, document) : document.importNode(node, false);
  }
}
