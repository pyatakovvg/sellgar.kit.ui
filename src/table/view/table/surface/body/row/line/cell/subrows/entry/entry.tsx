import React from 'react';

import {
  TableMeasurementContext,
  TableMeasurementPassContext,
  useTableEnvironment,
} from '../../../../../../../context/table-context';
import { ExpandTrigger } from '../../expand-trigger';
import { TreeTrigger } from '../../tree-trigger';

import s from './default.module.scss';

import type { TableColumnGeometry, TableRowGeometry } from '../../../../../../../../../runtime/types';
import type { SubrowEntry } from '../../../../../../../../../runtime/subrows/subrow-entry';

interface IProps {
  row: TableRowGeometry;
  column: TableColumnGeometry;
  entry: SubrowEntry;
}

export const Entry: React.FC<IProps> = (props) => {
  const environment = useTableEnvironment();
  const measurement = React.useContext(TableMeasurementContext);
  const measurementPass = React.useContext(TableMeasurementPassContext);
  const content = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(
    () =>
      content.current
        ? environment.browser.observeSubrowEntry(content.current, props.row.id, props.column, props.entry, measurement)
        : undefined,
    [
      environment.browser,
      props.row.id,
      props.column.id,
      props.column.measureContent,
      props.entry,
      measurement,
      measurementPass,
    ],
  );
  return (
    <div
      className={s.wrapper}
      data-subrow-entry={props.entry.cellId}
      data-subrow-start={props.entry.rowStart}
      data-subrow-span={props.entry.rowSpan}
      role={props.entry.label ? 'group' : undefined}
      aria-label={props.entry.label}
    >
      <div ref={content} className={s.content}>
        {environment.renderSubrow?.(props.row, props.column, props.entry, ExpandTrigger, TreeTrigger)}
      </div>
    </div>
  );
};
