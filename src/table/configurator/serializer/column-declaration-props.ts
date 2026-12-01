import type React from 'react';

import type { TableColumnProps } from '../types';
import type { TableColumnCompilationScope } from './column-compilation-scope';

export interface TableColumnDeclarationProps<TCellScope> extends Omit<TableColumnProps<unknown>, 'children'> {
  children?: React.ReactNode | ((scope: TableColumnCompilationScope<TCellScope>) => React.ReactNode);
}
