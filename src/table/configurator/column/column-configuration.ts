import type { TableColumnDefinition } from '../../core/column';
import type { ColumnReferenceBinding } from '../../runtime/columns/reference/column-reference';

export interface TableColumnConfiguration extends TableColumnDefinition, ColumnReferenceBinding {}
