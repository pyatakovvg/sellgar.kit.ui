import type { TableCellRenderScope } from '../types';

export interface TableSubrowCellRenderScope<TRoot, TItem> {
  readonly item: TItem;
  readonly itemIndex: number;
  readonly root: TableCellRenderScope<TRoot>;
  readonly sourceId: string;
  readonly cellId: string;
}
