import React from 'react';
import cn from 'classnames';

import { useTableEnvironment } from '../../../../../context/table-context';
import { useTableRow } from '../../context/row-context';

import s from './default.module.css';

export const Hover: React.FC = () => {
  const environment = useTableEnvironment();
  const row = useTableRow();

  return (
    <div className={cn(s.wrapper, { [s.separated]: row.index > 0 })} data-table-row-hover={row.id}>
      <div className={s.viewport}>{environment.renderHover?.(row.id)}</div>
    </div>
  );
};
