import React from 'react';

import { useTableEnvironment } from '../../../../../context/table-context';
import { useTableRow } from '../../context/row-context';

import s from './default.module.css';

export const Hover: React.FC = () => {
  const environment = useTableEnvironment();
  const row = useTableRow();

  return (
    <div className={s.wrapper} data-table-row-hover={row.id}>
      <div className={s.viewport}>{environment.renderHover?.(row.id)}</div>
    </div>
  );
};
