import React from 'react';

import { compileActions } from './compile-actions';
import { hasHeadContent } from './has-head-content';
import { resolveColumnSize } from './resolve-column-size';
import { visitDeclarations } from './visit-declarations';

import type { TableColumnConfiguration } from '../column/column-configuration';
import type { TableActionsProps, TableActionRenderer, TableHeadProps } from '../types';
import type { TableColumnCompilationScope } from './column-compilation-scope';
import type { TableColumnDeclarationProps } from './column-declaration-props';

export const compileColumn = <TCellScope>(
  element: React.ReactElement<TableColumnDeclarationProps<TCellScope>>,
  sourceIndex: number,
  declarationPath: string,
  scope: TableColumnCompilationScope<TCellScope>,
  columnId = element.key === null ? `column:${declarationPath}` : `key:${element.key}`,
): {
  column: TableColumnConfiguration;
  renderers: {
    readonly header: React.ReactNode;
    readonly actions: readonly TableActionRenderer[];
    cell(context: TCellScope): React.ReactNode;
  };
} => {
  const props = element.props;
  const children = typeof props.children === 'function' ? props.children({ ...scope }) : props.children;
  let head: React.ReactElement<TableHeadProps> | undefined;
  let cell: React.ReactElement<React.ComponentProps<typeof scope.Cell>> | undefined;
  let actions: React.ReactElement<TableActionsProps> | undefined;

  visitDeclarations(children, (child) => {
    if (child.type === scope.Head && React.isValidElement<TableHeadProps>(child)) {
      if (head) throw new Error(`Table column "${columnId}" contains duplicate Head declarations.`);

      head = child;
      return;
    }

    if (child.type === scope.Cell && React.isValidElement<React.ComponentProps<typeof scope.Cell>>(child)) {
      if (cell) throw new Error(`Table column "${columnId}" contains duplicate Cell declarations.`);

      cell = child;
      return;
    }

    if (child.type === scope.Actions && React.isValidElement<TableActionsProps>(child)) {
      if (actions) throw new Error(`Table column "${columnId}" contains duplicate Actions declarations.`);

      actions = child;
      return;
    }

    throw new Error(`Table column "${columnId}" accepts only Head, Cell and Actions declarations.`);
  });

  if (head && !hasHeadContent(head.props.label))
    throw new Error(`Table column "${columnId}" requires a non-empty Head label.`);

  if (!cell) throw new Error(`Table column "${columnId}" requires a Cell declaration.`);

  const cellProps = cell.props;

  return {
    column: {
      columnId,
      sourceIndex,
      columnRef: props.columnRef,
      inherit: props.inherit,
      width:
        typeof props.width === 'string' && /^\s*var\(\s*--numbers-/.test(props.width)
          ? resolveColumnSize(props.width, columnId, 'width')
          : props.width,
      minWidth: resolveColumnSize(props.minWidth, columnId, 'minWidth'),
      maxWidth: resolveColumnSize(props.maxWidth, columnId, 'maxWidth'),
      align: props.align,
      order: props.order,
      visible: props.visible,
      resizable: props.resizable === true,
      onResize: props.onResize,
      pinLeft: props.pinLeft,
      pinRight: props.pinRight,
      sort: props.sort,
    },
    renderers: {
      header: head?.props.label,
      actions: actions ? compileActions(actions.props) : [],
      cell: cellProps.render ?? (() => cellProps.children),
    },
  };
};
