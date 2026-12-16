import React from 'react';

import { ErrorWarningLineIcon } from '../../../../../icons';

import s from './exception.module.css';

export const Exception = () => {
  return (
    <div className={s.wrapper}>
      <ErrorWarningLineIcon />
    </div>
  );
};
