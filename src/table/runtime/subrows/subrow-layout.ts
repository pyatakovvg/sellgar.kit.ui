import type { SubrowEntry } from './subrow-entry';

export interface SubrowLayout {
  readonly rootId: string;
  readonly lineCount: number;
  readonly entriesByColumn: ReadonlyMap<string, readonly SubrowEntry[]>;
}
