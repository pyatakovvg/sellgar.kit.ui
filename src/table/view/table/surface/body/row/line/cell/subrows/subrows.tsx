import React from 'react';

import { Entry } from './entry';

import type { TableColumnGeometry, TableRowGeometry } from '../../../../../../../../runtime/types';
import type { SubrowEntry } from '../../../../../../../../runtime/subrows/subrow-entry';

interface IProps {
  row: TableRowGeometry;
  column: TableColumnGeometry;
  entries: readonly SubrowEntry[];
}

export const Subrows: React.FC<IProps> = (props) => (
  <>
    {props.entries.map((entry) => (
      <Entry key={entry.cellId} entry={entry} row={props.row} column={props.column} />
    ))}
  </>
);
