import { SubrowHeightConstraints } from '../subrows/subrow-height-constraints';
import { elementScale } from './coordinate-space';

import type { TableRuntime } from '../table-runtime';
import type { TableLineMeasurement } from '../types';
import type { SubrowLayout } from '../subrows/subrow-layout';
import type { SubrowEntry } from '../subrows/subrow-entry';
import type { SubrowHeightConstraint } from '../subrows/subrow-height-constraint';

interface LineReader {
  readonly element: HTMLElement;
  readonly layout: SubrowLayout;
  readonly observer: ResizeObserver;
  presented: boolean;
}

interface EntryReader {
  readonly element: HTMLElement;
  readonly rootId: string;
  readonly entry: SubrowEntry;
  readonly observer: ResizeObserver;
}

/** Measures mounted natural content, retains off-window constraints and reports the whole logical line. */
export class SubrowMeasurements {
  private readonly cache = new SubrowHeightConstraints();
  private readonly lines = new Map<HTMLElement, LineReader>();
  private readonly activeLines = new Map<string, LineReader>();
  private readonly knownLayouts = new Map<string, SubrowLayout>();
  private readonly entries = new Map<HTMLElement, EntryReader>();
  private readonly entriesByRoot = new Map<string, Set<HTMLElement>>();
  private readonly dirtyLines = new Set<HTMLElement>();
  private readonly dirtyEntries = new Set<HTMLElement>();
  private version = -1;
  private contentEpoch = -1;
  private cacheEpoch = 0;
  private scale = NaN;
  private active = true;

  constructor(
    private readonly runtime: TableRuntime,
    private readonly schedule: () => void,
    private readonly scaleY: () => number,
    private readonly present: (
      line: HTMLElement,
      layout: SubrowLayout,
      constraints: readonly SubrowHeightConstraint[],
    ) => void,
  ) {}

  observeLine(element: HTMLElement, layout: SubrowLayout): () => void {
    this.releaseLine(this.lines.get(element));
    const previous = this.knownLayouts.get(layout.rootId);
    this.knownLayouts.set(layout.rootId, layout);
    // Root identity can survive child collection edits. Virtual remounts reuse the same plan and retain width floors.
    if (previous && previous !== layout) this.runtime.invalidateContentWidths();
    const reader: LineReader = {
      element,
      layout,
      presented: false,
      observer: new ResizeObserver(() => {
        if (!this.active || this.lines.get(element) !== reader) return;
        this.dirtyLines.add(element);
        this.schedule();
      }),
    };
    this.lines.set(element, reader);
    this.activeLines.set(layout.rootId, reader);
    this.dirtyLines.add(element);
    for (const entry of this.entriesByRoot.get(layout.rootId) ?? []) this.dirtyEntries.add(entry);
    if (this.active) {
      reader.observer.observe(element);
      this.schedule();
    }
    return () => {
      if (this.lines.get(element) === reader) this.releaseLine(reader);
    };
  }

  observeEntry(element: HTMLElement, rootId: string, entry: SubrowEntry): () => void {
    this.releaseEntry(this.entries.get(element));
    const reader: EntryReader = {
      element,
      rootId,
      entry,
      observer: new ResizeObserver(() => {
        if (!this.active || this.entries.get(element) !== reader) return;
        this.dirtyEntries.add(element);
        this.schedule();
      }),
    };
    this.entries.set(element, reader);
    let rootEntries = this.entriesByRoot.get(rootId);
    if (!rootEntries) {
      rootEntries = new Set();
      this.entriesByRoot.set(rootId, rootEntries);
    }
    rootEntries.add(element);
    this.dirtyEntries.add(element);
    if (this.active) {
      reader.observer.observe(element);
      this.schedule();
    }
    return () => {
      if (this.entries.get(element) === reader) this.releaseEntry(reader);
    };
  }

  flush(): readonly TableLineMeasurement[] {
    if (!this.active) return [];
    const state = this.runtime.getSnapshot();
    const version = state.version;
    const scale = this.scaleY();
    if (!Number.isFinite(scale) || scale <= 0) return [];
    if (version !== this.version || state.contentEpoch !== this.contentEpoch || scale !== this.scale) {
      this.version = version;
      this.contentEpoch = state.contentEpoch;
      this.cacheEpoch++;
      this.scale = scale;
      this.lines.forEach((_, element) => this.dirtyLines.add(element));
      this.entries.forEach((_, element) => this.dirtyEntries.add(element));
    }
    if (!this.dirtyLines.size && !this.dirtyEntries.size) return [];

    const entries = [...this.dirtyEntries].flatMap((element) => {
      const entry = this.entries.get(element);
      const line = entry && this.activeLines.get(entry.rootId);
      return entry && line?.element.isConnected && element.isConnected && line.element.contains(element) ? [entry] : [];
    });
    const lines = new Set<LineReader>();
    for (const element of this.dirtyLines) {
      const line = this.lines.get(element);
      if (line && element.isConnected && this.activeLines.get(line.layout.rootId) === line) lines.add(line);
    }
    for (const entry of entries) lines.add(this.activeLines.get(entry.rootId)!);
    this.dirtyLines.clear();
    this.dirtyEntries.clear();

    const presentation = new Set<LineReader>();
    for (const line of lines) {
      const widths = new Map<string, number>();
      for (const columnId of line.layout.entriesByColumn.keys()) {
        const column = this.runtime.getColumnGeometry(columnId);
        if (column) widths.set(columnId, column.width);
      }
      if (this.cache.configure(line.layout, { epoch: this.cacheEpoch, widths }) || !line.presented)
        presentation.add(line);
    }
    const borders = new Map<HTMLElement, { top: number; bottom: number }>();
    for (const reader of entries) {
      const height = this.entryHeight(reader, scale, borders);
      if (this.cache.measure(reader.rootId, reader.entry.cellId, height, this.cacheEpoch))
        presentation.add(this.activeLines.get(reader.rootId)!);
    }

    for (const line of presentation) {
      this.present(line.element, line.layout, this.cache.get(line.layout.rootId));
      line.presented = true;
    }
    return [...lines].flatMap((line) => {
      const height = line.element.getBoundingClientRect().height / scale;
      return Number.isFinite(height) && height >= 0
        ? [{ kind: 'line' as const, rowId: line.layout.rootId, height, version }]
        : [];
    });
  }

  retain(rootIds: ReadonlySet<string>): void {
    this.cache.retain(rootIds);
    for (const id of this.knownLayouts.keys()) if (!rootIds.has(id)) this.knownLayouts.delete(id);
    for (const reader of this.lines.values()) if (!rootIds.has(reader.layout.rootId)) this.releaseLine(reader);
    for (const reader of this.entries.values()) if (!rootIds.has(reader.rootId)) this.releaseEntry(reader);
  }

  pause(): void {
    this.active = false;
    for (const reader of this.lines.values()) reader.observer.disconnect();
    for (const reader of this.entries.values()) reader.observer.disconnect();
    this.dirtyLines.clear();
    this.dirtyEntries.clear();
  }

  resume(): void {
    if (this.active) return;
    this.active = true;
    for (const reader of this.lines.values()) {
      reader.presented = false;
      reader.observer.observe(reader.element);
      this.dirtyLines.add(reader.element);
    }
    for (const reader of this.entries.values()) {
      reader.observer.observe(reader.element);
      this.dirtyEntries.add(reader.element);
    }
    if (this.lines.size || this.entries.size) this.schedule();
  }

  clear(): void {
    for (const reader of this.lines.values()) this.releaseLine(reader);
    for (const reader of this.entries.values()) this.releaseEntry(reader);
    this.cache.retain(new Set());
    this.knownLayouts.clear();
    this.version = -1;
    this.contentEpoch = -1;
    this.scale = NaN;
  }

  private releaseLine(reader?: LineReader): void {
    if (!reader) return;
    reader.observer.disconnect();
    this.lines.delete(reader.element);
    this.dirtyLines.delete(reader.element);
    if (this.activeLines.get(reader.layout.rootId) === reader) this.activeLines.delete(reader.layout.rootId);
  }

  private entryHeight(
    reader: EntryReader,
    scale: number,
    borders: Map<HTMLElement, { top: number; bottom: number }>,
  ): number {
    const height = reader.element.getBoundingClientRect().height / scale;
    const first = reader.entry.rowStart === 1;
    const count = this.activeLines.get(reader.rootId)?.layout.lineCount;
    const last = reader.entry.rowStart + reader.entry.rowSpan === (count ?? 0) + 1;
    if (!first && !last) return height;
    const cell = reader.element.closest<HTMLElement>('[data-subrow-column]');
    if (!cell) return height;

    let edges = borders.get(cell);
    if (!edges) {
      const style = getComputedStyle(cell);
      const top = Number.parseFloat(style.borderTopWidth) || 0;
      const bottom = Number.parseFloat(style.borderBottomWidth) || 0;
      const factor = top || bottom ? elementScale(cell, 'Y') / scale : 0;
      edges = { top: top * factor, bottom: bottom * factor };
      borders.set(cell, edges);
    }
    // A subgrid's outside borders contribute to its edge tracks. Parent-grid ghosts must retain the same bounds.
    return height + (first ? edges.top : 0) + (last ? edges.bottom : 0);
  }

  private releaseEntry(reader?: EntryReader): void {
    if (!reader) return;
    reader.observer.disconnect();
    this.entries.delete(reader.element);
    const rootEntries = this.entriesByRoot.get(reader.rootId);
    rootEntries?.delete(reader.element);
    if (!rootEntries?.size) this.entriesByRoot.delete(reader.rootId);
    this.dirtyEntries.delete(reader.element);
  }
}
