import React from 'react';

import type { TableCellRenderContext, TableExpandedRenderContext } from '../core/column';
import type { TableProps } from './table-props';
import type { TableSubrowsComponent } from './subrows/subrows-component';
import type { TableColumnConfiguration } from './column/column-configuration';
import type { TableSubrowsConfiguration } from './subrows/subrows-configuration';

export interface TableData<T extends object> {
  readonly nodes: readonly T[];
}

export interface TableHeadProps {
  label: React.ReactNode;
}

export interface TableExpandTriggerProps {
  children: React.ReactNode | ((state: { expanded: boolean }) => React.ReactNode);
}

export interface TableCellRenderScope<T> extends TableCellRenderContext<T> {
  ExpandTrigger: React.FC<TableExpandTriggerProps>;
  TreeTrigger: React.FC;
}

export interface TableCellProps<T> {
  children?: React.ReactNode;
  render?(context: TableCellRenderScope<T>): React.ReactNode;
}

export interface TableExpandProps<T> {
  children?: React.ReactNode;
  render?(context: TableExpandedRenderContext<T>): React.ReactNode;
}

export interface TableActionProps<TState> {
  state: TState;
  disabled?: boolean;
  onAction(): void;
  children(scope: { state: TState }): React.ReactNode;
}

export interface TableActionComponent {
  <TState>(props: TableActionProps<TState>): React.ReactNode;
}

export interface TableActionsScope {
  Action: TableActionComponent;
}

export interface TableActionsProps {
  children?: React.ReactNode | ((scope: TableActionsScope) => React.ReactNode);
}

export interface TableColumnScope<T> {
  Head: React.FC<TableHeadProps>;
  Cell: React.FC<TableCellProps<T>>;
  Actions: React.FC<TableActionsProps>;
}

export type TableColumnSize = number | `var(--numbers-${number})` | `var(--numbers-${number}_${number})`;

export interface TableColumnProps<T> extends Omit<
  TableColumnConfiguration,
  'columnId' | 'sourceIndex' | 'minWidth' | 'maxWidth'
> {
  minWidth?: TableColumnSize;
  maxWidth?: TableColumnSize;
  children?: React.ReactNode | ((scope: TableColumnScope<T>) => React.ReactNode);
}

export interface TableRootScope<T> {
  Column: React.FC<TableColumnProps<T>>;
  Empty: React.FC<React.PropsWithChildren>;
  Expand: React.FC<TableExpandProps<T>>;
  Subrows: TableSubrowsComponent<T, T>;
}

export interface TableConfigurationInput<T extends object> extends TableProps<T> {
  children?: React.ReactNode | ((scope: TableRootScope<NoInfer<T>>) => React.ReactNode);
}

export interface TableActionRenderer {
  readonly id: string;
  readonly disabled: boolean;
  onAction(): void;
  render(): React.ReactNode;
}

export interface TableColumnRenderers<T> {
  readonly header: React.ReactNode;
  readonly actions: readonly TableActionRenderer[];
  cell(context: TableCellRenderScope<T>): React.ReactNode;
}

export interface TableRenderers<T> {
  readonly columns: ReadonlyMap<string, TableColumnRenderers<T>>;
  readonly empty?: () => React.ReactNode;
  readonly expanded?: (context: TableExpandedRenderContext<T>) => React.ReactNode;
}

export interface TableConfiguration<T extends object> extends TableProps<T> {
  readonly hasHeader: boolean;
  readonly columns: readonly TableColumnConfiguration[];
  readonly renderers: TableRenderers<T>;
  readonly subrows?: TableSubrowsConfiguration<T>;
}
