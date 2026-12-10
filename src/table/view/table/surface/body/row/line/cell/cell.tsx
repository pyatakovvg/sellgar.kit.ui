import React from 'react';
import cn from 'classnames';

import {
  TableMeasurementContext,
  TableMeasurementPassContext,
  useTableEnvironment,
} from '../../../../../context/table-context';

import { ExpandTrigger } from './expand-trigger';
import { TreeTrigger } from './tree-trigger/index.ts';
import { SubrowContext } from '../context/subrow-context';
import { Subrows } from './subrows';

import s from './default.module.scss';

import type { TableColumnGeometry, TableRowGeometry } from '../../../../../../../runtime/types';

interface IProps {
  row: TableRowGeometry;
  column: TableColumnGeometry;
  measurement?: boolean;
  measurementPass?: number;
}

const CellComponent: React.FC<IProps> = (props) => {
  const environment = useTableEnvironment();
  const subrows = React.useContext(SubrowContext);
  const inheritedMeasurement = React.useContext(TableMeasurementContext);
  React.useSyncExternalStore(
    environment.selection.subscribe,
    () => environment.selection.getRowStatus(props.row.id).selected,
    () => environment.selection.getRowStatus(props.row.id).selected,
  );
  const emptySubrows = Boolean(subrows) && !subrows?.entriesByColumn.get(props.column.id)?.length;
  const content = React.useRef<HTMLDivElement>(null);
  const align = environment.align(props.column.id);
  const treeTrigger = props.row.treeExpanded === undefined ? React.Fragment : TreeTrigger;
  const wrapperClassName = cn(s.wrapper, {
    [s.separated]: props.row.index > 0,
    [s['align--center']]: align === 'center',
    [s['align--right']]: align === 'right',
    [s.subrows]: Boolean(subrows),
  });
  React.useLayoutEffect(
    () =>
      content.current && !props.column.compensator
        ? environment.browser.observeCell(
            content.current,
            props.row.id,
            props.column.id,
            props.column.measureContent,
            props.measurement || emptySubrows,
          )
        : undefined,
    [
      environment.browser,
      props.row.id,
      props.column.id,
      props.column.measureContent,
      props.column.compensator,
      Boolean(subrows),
      emptySubrows,
      props.measurement,
      props.measurementPass,
    ],
  );
  return (
    <TableMeasurementContext.Provider value={inheritedMeasurement || props.measurement === true}>
      <TableMeasurementPassContext.Provider value={props.measurementPass ?? 0}>
        <div
          ref={emptySubrows ? content : undefined}
          className={wrapperClassName}
          role="cell"
          data-table-measurement={props.measurement || undefined}
          aria-hidden={props.measurement || undefined}
          inert={props.measurement || undefined}
          aria-colindex={props.column.index + 1}
          data-column-id={props.column.id}
          data-column-region={props.column.region}
          data-table-compensator={props.column.compensator || undefined}
          data-subrow-column={subrows ? 'true' : undefined}
        >
          {!props.column.compensator &&
            (subrows ? (
              <Subrows
                row={props.row}
                column={props.column}
                entries={subrows.entriesByColumn.get(props.column.id) ?? []}
              />
            ) : (
              <div ref={content} className={s.content}>
                {environment.renderCell(props.row, props.column, ExpandTrigger, treeTrigger)}
              </div>
            ))}
        </div>
      </TableMeasurementPassContext.Provider>
    </TableMeasurementContext.Provider>
  );
};

export const Cell = React.memo(CellComponent);
