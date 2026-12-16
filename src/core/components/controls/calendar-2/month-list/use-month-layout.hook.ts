import React from 'react';

import { getMonthWeeksCount } from '../../../../systems/date-time';

export interface IMonthLayout {
  rowHeight: number;
  titleHeight: number;
  totalHeight: number;
  getMonthTop(monthIndex: number): number;
  getMonthHeight(monthIndex: number): number;
  findMonthAt(top: number): number;
}

export const useMonthLayout = (
  firstMonth: number,
  lastMonth: number,
  rowHeight: number,
  titleHeight: number,
): IMonthLayout => {
  return React.useMemo(() => {
    const count = Math.max(lastMonth - firstMonth + 1, 0);
    const offsets = new Float64Array(count + 1);

    for (let index = 0; index < count; index++) {
      const monthHeight = titleHeight + getMonthWeeksCount(firstMonth + index) * rowHeight;

      offsets[index + 1] = offsets[index] + monthHeight;
    }

    const clampIndex = (monthIndex: number) => Math.min(Math.max(monthIndex - firstMonth, 0), count);

    const findMonthAt = (top: number): number => {
      let low = 0;
      let high = count - 1;

      while (low < high) {
        const middle = (low + high + 1) >> 1;

        if (offsets[middle] <= top) {
          low = middle;
        } else {
          high = middle - 1;
        }
      }

      return firstMonth + low;
    };

    return {
      rowHeight,
      titleHeight,
      totalHeight: offsets[count],
      getMonthTop: (monthIndex: number) => offsets[clampIndex(monthIndex)],
      getMonthHeight: (monthIndex: number) => {
        const index = clampIndex(monthIndex);

        return index < count ? offsets[index + 1] - offsets[index] : 0;
      },
      findMonthAt,
    };
  }, [firstMonth, lastMonth, rowHeight, titleHeight]);
};
