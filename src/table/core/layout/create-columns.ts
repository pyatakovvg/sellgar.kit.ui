import { TABLE_MIN_COLUMN_WIDTH } from '../column';
import { clamp } from './column-layout';

import type { TableColumnDefinition } from '../column';
import type { GeometryColumn } from './types';

export const createGeometryColumns = (definitions: readonly TableColumnDefinition[]): GeometryColumn[] =>
  definitions
    .filter((column) => column.visible !== false)
    .toSorted((a, b) => (a.order ?? a.sourceIndex) - (b.order ?? b.sourceIndex))
    .map((column) => {
      const declaredWidth = typeof column.width === 'number' ? column.width : undefined;
      const floor = column.minWidth ?? TABLE_MIN_COLUMN_WIDTH;
      const width = declaredWidth === undefined ? undefined : clamp(declaredWidth, floor, column.maxWidth ?? Infinity);

      return {
        id: column.columnId,
        mode: width === undefined ? 'auto' : 'fixed',
        width: width ?? 0,
        floor,
        max: column.maxWidth ?? Infinity,
        resizable: column.resizable === true,
        measureContent: width === undefined,
        ...(declaredWidth === undefined ? { resizeFloor: floor } : { declaredWidth }),
        ...(column.pinLeft ? { pin: 'left' as const } : column.pinRight ? { pin: 'right' as const } : {}),
      };
    });
