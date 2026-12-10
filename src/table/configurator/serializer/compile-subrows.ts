import React from 'react';

import { Actions } from '../actions/actions';
import { Head } from '../head/head';
import { SubrowCell } from '../subrows/subrow-cell';
import { SubrowColumn } from '../subrows/subrow-column';
import { Subrows } from '../subrows/subrows';
import { compileColumn } from './compile-column';
import { visitDeclarations } from './visit-declarations';

import type { TableColumnConfiguration } from '../column/column-configuration';
import type { TableSubrowCellRenderScope } from '../subrows/subrow-cell-render-scope';
import type { TableSubrowColumnProps } from '../subrows/subrow-column-props';
import type { TableSubrowColumnRenderers } from '../subrows/subrow-column-renderers';
import type { TableSubrowColumnScope } from '../subrows/subrow-column-scope';
import type { TableSubrowsConfiguration } from '../subrows/subrows-configuration';
import type { TableSubrowsProps } from '../subrows/subrows-props';
import type { TableSubrowsSchema } from '../subrows/subrows-schema';
import type { TableSubrowsScope } from '../subrows/subrows-scope';

export const compileSubrows = <TRoot>(
  element: React.ReactElement<TableSubrowsProps<TRoot, object, object>>,
  sourceIndex: number,
  declarationPath: string,
): { columns: readonly TableColumnConfiguration[]; configuration: TableSubrowsConfiguration<TRoot> } => {
  const columns: TableColumnConfiguration[] = [];
  const renderers = new Map<string, TableSubrowColumnRenderers<TRoot>>();
  const groupId = `subrows:${declarationPath}`;
  const columnIds: string[] = [];
  const scope: TableSubrowsScope<TRoot, object> = { Column: SubrowColumn, Subrows };
  const columnScope: TableSubrowColumnScope<TRoot, object> = { Head, Cell: SubrowCell, Actions };
  let subrows: TableSubrowsSchema | undefined;

  if (typeof element.props.accessor !== 'function') {
    throw new TypeError(`Table Subrows "${groupId}" requires an accessor function.`);
  }
  if (element.props.label !== undefined && typeof element.props.label !== 'function') {
    throw new TypeError(`Table Subrows "${groupId}" label must be a function.`);
  }
  if (typeof element.props.children !== 'function') {
    throw new TypeError(`Table Subrows "${groupId}" requires a declaration scope function.`);
  }

  visitDeclarations(element.props.children(scope), (child, path) => {
    if (child.type === SubrowColumn && React.isValidElement<TableSubrowColumnProps<TRoot, object>>(child)) {
      const localId = child.key === null ? `column:${path}` : `key:${child.key}`;
      const columnId = JSON.stringify([groupId, localId]);
      const result = compileColumn<TableSubrowCellRenderScope<TRoot, object>>(
        child,
        sourceIndex + columns.length,
        path,
        columnScope,
        columnId,
      );

      columns.push(result.column);
      columnIds.push(columnId);
      renderers.set(columnId, result.renderers);
      return;
    }

    if (child.type === Subrows && React.isValidElement<TableSubrowsProps<TRoot, object, object>>(child)) {
      if (subrows) throw new Error(`Table Subrows "${groupId}" contains duplicate Subrows declarations.`);

      const nested = compileSubrows(child, sourceIndex + columns.length, `${declarationPath}/${path}`);

      columns.push(...nested.columns);
      subrows = nested.configuration.schema;
      for (const [columnId, renderer] of nested.configuration.renderers) renderers.set(columnId, renderer);
      return;
    }

    throw new Error(`Table Subrows "${groupId}" accepts only Column and Subrows declarations.`);
  });

  return {
    columns,
    configuration: {
      schema: {
        groupId,
        columnIds,
        accessor: element.props.accessor,
        subrows,
        ...(element.props.label === undefined ? {} : { label: element.props.label }),
      },
      renderers,
    },
  };
};
