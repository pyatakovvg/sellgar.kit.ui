import type React from 'react';

import type { TableSubrowsProps } from './subrows-props';

export interface TableSubrowsComponent<TRoot, TParent> {
  <TItem extends object>(props: TableSubrowsProps<TRoot, TParent, TItem>): React.ReactNode;
}
