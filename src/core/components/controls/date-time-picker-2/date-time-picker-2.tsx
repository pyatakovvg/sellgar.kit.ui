import React from 'react';

import { DatePicker2 } from '../date-picker-2';

import type { IDatePicker2SingleProps } from '../date-picker-2';

export type TDateTimePicker2Props = Omit<IDatePicker2SingleProps, 'mode' | 'timeSelection'>;

export const DateTimePicker2: React.FC<TDateTimePicker2Props> = (props) => {
  return <DatePicker2 {...props} mode={'single'} timeSelection />;
};
