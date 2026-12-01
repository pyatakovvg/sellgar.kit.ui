import type React from 'react';

import type { TableActionRenderer } from '../types';
import type { TableSubrowCellRenderScope } from './subrow-cell-render-scope';

export interface TableSubrowColumnRenderers<TRoot> {
  readonly header: React.ReactNode;
  readonly actions: readonly TableActionRenderer[];
  cell(context: TableSubrowCellRenderScope<TRoot, object>): React.ReactNode;
}
