import type React from 'react';

import type { TableColumnProps } from '../types';
import type { TableSubrowColumnScope } from './subrow-column-scope';

export interface TableSubrowColumnProps<TRoot, TItem> extends Omit<TableColumnProps<TRoot>, 'children'> {
  children?: React.ReactNode | ((scope: TableSubrowColumnScope<TRoot, TItem>) => React.ReactNode);
}
