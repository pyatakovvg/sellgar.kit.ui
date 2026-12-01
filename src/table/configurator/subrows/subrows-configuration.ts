import type { TableSubrowColumnRenderers } from './subrow-column-renderers';
import type { TableSubrowsSchema } from './subrows-schema';

export interface TableSubrowsConfiguration<TRoot> {
  readonly schema: TableSubrowsSchema;
  readonly renderers: ReadonlyMap<string, TableSubrowColumnRenderers<TRoot>>;
}
