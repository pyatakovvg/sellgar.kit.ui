import type React from 'react';

import type { TableActionsProps, TableHeadProps } from '../types';

export interface TableColumnCompilationScope<TCellScope> {
  Head: React.FC<TableHeadProps>;
  Cell: React.FC<{
    children?: React.ReactNode;
    render?(context: TCellScope): React.ReactNode;
  }>;
  Actions: React.FC<TableActionsProps>;
}
