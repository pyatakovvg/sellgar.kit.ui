import type React from 'react';

import type { TableSubrowCellRenderScope } from './subrow-cell-render-scope';

export interface TableSubrowCellProps<TRoot, TItem> {
  children?: React.ReactNode;
  render?(context: TableSubrowCellRenderScope<TRoot, TItem>): React.ReactNode;
}
