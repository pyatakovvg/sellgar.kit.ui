import type React from 'react';

import type { TableSubrowsScope } from './subrows-scope';

export interface TableSubrowsProps<TRoot, TParent, TItem extends object> {
  accessor(parent: TParent): readonly TItem[] | null | undefined;
  label?(item: NoInfer<TItem>): string;
  children: (scope: TableSubrowsScope<TRoot, TItem>) => React.ReactNode;
}
