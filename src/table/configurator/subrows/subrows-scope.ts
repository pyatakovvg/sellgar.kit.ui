import type React from 'react';

import type { TableSubrowColumnProps } from './subrow-column-props';
import type { TableSubrowsComponent } from './subrows-component';

export interface TableSubrowsScope<TRoot, TItem> {
  Column: React.FC<TableSubrowColumnProps<TRoot, TItem>>;
  Subrows: TableSubrowsComponent<TRoot, TItem>;
}
