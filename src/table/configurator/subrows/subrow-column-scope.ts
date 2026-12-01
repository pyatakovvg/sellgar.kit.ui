import type React from 'react';

import type { TableActionsProps, TableHeadProps } from '../types';
import type { TableSubrowCellProps } from './subrow-cell-props';

export interface TableSubrowColumnScope<TRoot, TItem> {
  Head: React.FC<TableHeadProps>;
  Cell: React.FC<TableSubrowCellProps<TRoot, TItem>>;
  Actions: React.FC<TableActionsProps>;
}
