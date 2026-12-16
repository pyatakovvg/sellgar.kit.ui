import React from 'react';

import { AddLineIcon, SubtractLineIcon } from '../../../../../icons';

import s from './default.module.css';

interface IProps {
  label: React.ReactNode;
  isExpanded: boolean;
  showExpandIcon: boolean;
}

export const Control: React.FC<IProps> = (props) => {
  return (
    <div className={s.wrapper}>
      <div className={s.content}>{props.label}</div>
      {props.showExpandIcon && (
        <div className={s['expand-icon']}>{props.isExpanded ? <SubtractLineIcon /> : <AddLineIcon />}</div>
      )}
    </div>
  );
};
