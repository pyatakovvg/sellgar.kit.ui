import React from 'react';

import { validateTableColumns } from '../../core/validate-columns';
import { Column } from '../column/column';
import { Head } from '../head/head';
import { Cell } from '../cell/cell';
import { Actions } from '../actions/actions';
import { Empty } from '../empty/empty';
import { Expand } from '../expand/expand';
import { Subrows } from '../subrows/subrows';
import { compileColumn } from './compile-column';
import { compileSubrows } from './compile-subrows';
import { createSelectionColumn } from './selection-column';
import { visitDeclarations } from './visit-declarations';

import type { TableColumnConfiguration } from '../column/column-configuration';
import type {
  TableColumnProps,
  TableColumnScope,
  TableColumnRenderers,
  TableConfiguration,
  TableConfigurationInput,
  TableExpandProps,
  TableRenderers,
  TableRootScope,
} from '../types';
import type { TableSubrowsConfiguration } from '../subrows/subrows-configuration';
import type { TableSubrowsProps } from '../subrows/subrows-props';

export const compileTableConfiguration = <T extends object>(
  input: TableConfigurationInput<T>,
): TableConfiguration<T> => {
  const { children: declarations, ...props } = input;
  const columns: TableColumnConfiguration[] = [];
  const columnRenderers = new Map<string, TableColumnRenderers<T>>();
  const scope: TableRootScope<T> = { Column, Empty, Expand, Subrows };
  const columnScope: TableColumnScope<T> = { Head, Cell, Actions };
  let empty: TableRenderers<T>['empty'];
  let expanded: TableRenderers<T>['expanded'];
  let subrows: TableSubrowsConfiguration<T> | undefined;
  const children = typeof declarations === 'function' ? declarations(scope) : declarations;

  visitDeclarations(children, (element, path) => {
    if (element.type === Column && React.isValidElement<TableColumnProps<T>>(element)) {
      const result = compileColumn(element, columns.length, path, columnScope);

      columns.push(result.column);
      columnRenderers.set(result.column.columnId, result.renderers);
      return;
    }

    if (element.type === Subrows && React.isValidElement<TableSubrowsProps<T, object, object>>(element)) {
      if (subrows) throw new Error('Table configuration contains duplicate Subrows declarations.');

      const result = compileSubrows(element, columns.length, path);

      columns.push(...result.columns);
      subrows = result.configuration;
      return;
    }

    if (element.type === Empty && React.isValidElement<React.PropsWithChildren>(element)) {
      if (empty) throw new Error('Table configuration contains duplicate Empty declarations.');

      empty = () => element.props.children;
      return;
    }

    if (element.type === Expand && React.isValidElement<TableExpandProps<T>>(element)) {
      if (expanded) throw new Error('Table configuration contains duplicate Expand declarations.');

      expanded = element.props.render ?? (() => element.props.children);
      return;
    }

    throw new Error('Table configuration accepts only Column, Empty, Expand and Subrows declarations.');
  });

  validateTableColumns(columns);
  if (input.select?.isUse) columns.unshift(createSelectionColumn());

  return {
    ...props,
    columns,
    hasHeader: columns.some(
      (column) =>
        column.visible !== false &&
        (columnRenderers.get(column.columnId) ?? subrows?.renderers.get(column.columnId))?.header !== undefined,
    ),
    renderers: { columns: columnRenderers, empty, expanded },
    ...(subrows ? { subrows } : {}),
  };
};
