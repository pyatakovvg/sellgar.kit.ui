import type { GeometryColumn, Layout, LayoutAnchor } from './types';

export const resizeMinimum = (column: GeometryColumn): number => column.resizeFloor ?? column.floor;

// A compensated base may be below content demand without becoming a manual width.
export const automaticMinimum = (column: GeometryColumn, base?: number): number =>
  column.manual === undefined
    ? Math.max(resizeMinimum(column), Math.min(column.floor, base ?? column.floor))
    : resizeMinimum(column);

export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

// Equal-share allocation retained from the geometry experiment; no public weight API.
export const distribute = (target: number, lows: number[], highs: number[]): number[] => {
  const minimum = lows.reduce((sum, value) => sum + value, 0);
  const maximum = highs.reduce((sum, value) => sum + value, 0);
  if (target <= minimum) return lows.slice();
  if (target >= maximum) return highs.slice();
  let left = 0;
  let right = Math.max(target, ...lows);
  for (let i = 0; i < 64; i++) {
    const middle = (left + right) / 2;
    const total = lows.reduce((sum, low, index) => sum + clamp(middle, low, highs[index]), 0);
    if (total < target) left = middle;
    else right = middle;
  }
  return lows.map((low, index) => clamp((left + right) / 2, low, highs[index]));
};

// Apply equal deltas to the existing allocation, retaining directed differences.
const redistribute = (target: number, current: number[], lows: number[], highs: number[]): number[] => {
  if (Math.abs(target - current.reduce((sum, width) => sum + width, 0)) < 1e-7) return current.slice();
  const minimum = lows.reduce((sum, width) => sum + width, 0);
  const maximum = highs.reduce((sum, width) => sum + width, 0);
  if (target <= minimum) return lows.slice();
  if (target >= maximum) return highs.slice();
  let left = -Math.max(0, ...current);
  let right = Math.max(0, target);
  for (let i = 0; i < 64; i++) {
    const delta = (left + right) / 2;
    const total = current.reduce((sum, width, index) => sum + clamp(width + delta, lows[index], highs[index]), 0);
    if (total < target) left = delta;
    else right = delta;
  }
  return current.map((width, index) => clamp(width + (left + right) / 2, lows[index], highs[index]));
};

export const result = (columns: GeometryColumn[], container: number, base: number[], actual?: number[]): Layout => {
  const resolvedBase = base.slice();
  const precise =
    actual?.slice() ??
    columns.map((column, index) =>
      column.mode === 'fixed'
        ? column.width
        : clamp(Math.max(base[index], column.manual ?? 0), resizeMinimum(column), column.max),
    );
  const compensator = columns.findIndex((column) => column.compensator);
  if (compensator >= 0) {
    precise[compensator] = Math.max(
      0,
      container - precise.reduce((sum, width, index) => sum + (index === compensator ? 0 : width), 0),
    );
    resolvedBase[compensator] = precise[compensator];
  }
  const widths = precise.map((width) => {
    const half = Math.round(width * 2) / 2;
    return Math.abs(width - half) < 1e-7 ? half : width;
  });
  const rounded = widths.reduce((sum, width) => sum + width, 0);
  if (rounded < container - 1e-7) {
    throw new RangeError('Column widths must fill the available container width.');
  }
  return {
    base: resolvedBase,
    widths,
    total: rounded,
    overflow: Math.max(0, rounded - container),
    underfill: Math.max(0, container - rounded),
  };
};

export const automatic = (columns: GeometryColumn[], container: number, anchor?: LayoutAnchor): Layout => {
  const autos = columns
    .map((column, index) => (column.mode === 'auto' && !column.compensator && column.manual === undefined ? index : -1))
    .filter((index) => index >= 0);
  const compensator = columns.findIndex((column) => column.compensator);
  if (autos.length === 0 && compensator < 0 && !columns.some((column) => column.mode === 'auto'))
    throw new Error('Table geometry must contain at least one automatic column.');
  if (autos.length === 0)
    return result(
      columns,
      container,
      columns.map((column) => column.manual ?? column.width),
    );
  const fixed = columns.reduce(
    (sum, column) => sum + (column.mode === 'fixed' ? column.width : (column.manual ?? 0)),
    0,
  );
  let target = container - fixed;
  if (anchor) {
    const prior = autos.reduce((sum, index) => sum + anchor.bases[index], 0);
    const reserve = compensator >= 0 ? anchor.bases[compensator] : 0;
    target =
      container < anchor.container
        ? prior + Math.min(0, container - anchor.container + reserve)
        : Math.max(prior, target - reserve);
  }
  const lows = autos.map((i) => automaticMinimum(columns[i], anchor?.bases[i]));
  const highs = autos.map((i) => columns[i].max);
  const allocated = anchor
    ? redistribute(
        target,
        autos.map((i) => anchor.bases[i]),
        lows,
        highs,
      )
    : distribute(target, lows, highs);
  const base = columns.map((column) => column.manual ?? column.width);
  autos.forEach((index, i) => {
    base[index] = allocated[i];
  });
  return result(columns, container, base);
};

// Nested tables share an assigned surface but calculate their own demand from
// the viewport. Filling a wider shared surface must not increase that demand.
export const sharedLayout = (
  columns: GeometryColumn[],
  container: number,
  available: number,
  anchor?: LayoutAnchor,
): Layout => {
  const layout = automatic(columns, available, anchor);
  if (layout.total >= container - 1e-7) return result(columns, container, layout.base, layout.widths);
  const autos = columns
    .map((column, index) => (column.mode === 'auto' && !column.compensator && column.manual === undefined ? index : -1))
    .filter((index) => index >= 0);
  const fixed = columns.reduce(
    (sum, column) => sum + (column.mode === 'fixed' ? column.width : (column.manual ?? 0)),
    0,
  );
  const allocated = redistribute(
    container - fixed,
    autos.map((i) => layout.widths[i]),
    autos.map((i) => layout.widths[i]),
    autos.map((i) => columns[i].max),
  );
  const widths = layout.widths.slice();
  const base = layout.base.slice();
  autos.forEach((index, offset) => {
    if (allocated[offset] > widths[index] + 1e-7) base[index] = allocated[offset];
    widths[index] = allocated[offset];
  });
  return result(columns, container, base, widths);
};

export const resizeBounds = (
  columns: GeometryColumn[],
  layout: Layout,
  container: number,
  index: number,
): { min: number; max: number } => {
  const column = columns[index];
  const removableOverflow = Math.max(0, layout.total - container);
  if (column.mode === 'auto') {
    return {
      min: columns.some((item, i) => i > index && item.compensator)
        ? resizeMinimum(column)
        : Math.max(layout.base[index], layout.widths[index] - removableOverflow),
      max: column.max,
    };
  }

  const rightGrowth = columns.reduce(
    (sum, item, i) =>
      i > index && item.mode === 'auto' && item.manual === undefined ? sum + item.max - layout.widths[i] : sum,
    0,
  );
  return {
    min: Math.max(resizeMinimum(column), layout.widths[index] - removableOverflow - rightGrowth),
    max: column.max,
  };
};

export const resizeDirections = (
  columns: GeometryColumn[],
  layout: Layout,
  container: number,
  index: number,
): { left: boolean; right: boolean } => {
  if (columns[index].resizable !== true) return { left: false, right: false };
  const bounds = resizeBounds(columns, layout, container, index);
  return {
    left: layout.widths[index] > bounds.min + 1e-7,
    right: layout.widths[index] < bounds.max - 1e-7,
  };
};

const resizeMutable = (
  columns: GeometryColumn[],
  layout: Layout,
  container: number,
  index: number,
  target: number,
): Layout => {
  const column = columns[index];
  const widths = layout.widths.slice();
  const base = layout.base.slice();
  const bounds = resizeBounds(columns, layout, container, index);
  if (column.mode === 'auto') {
    const width = clamp(target, bounds.min, bounds.max);
    if (width < base[index]) base[index] = width;
    if (column.resizeFloor === undefined && Math.abs(width - base[index]) < 1e-7) delete column.manual;
    else column.manual = width;
    widths[index] = width;
    return result(columns, container, base, widths);
  }
  const right = columns
    .map((item, i) => (i > index && item.mode === 'auto' && !item.compensator && item.manual === undefined ? i : -1))
    .filter((i) => i >= 0);
  const width = clamp(target, bounds.min, bounds.max);
  const delta = width - widths[index];
  column.width = width;
  if (Math.abs(delta) > 1e-7) column.manual = width;
  widths[index] = width;
  const baseBefore = right.reduce((sum, i) => sum + layout.base[i], 0);
  const baseTotal = columns.reduce(
    (sum, item, i) => sum + (item.mode === 'fixed' ? layout.widths[i] : layout.base[i]),
    0,
  );
  const reserve = columns.reduce((sum, item, i) => sum + (i > index && item.compensator ? layout.widths[i] : 0), 0);
  const baseNeeded =
    delta >= 0 ? baseBefore - Math.max(0, delta - reserve) : baseBefore + Math.max(0, container - baseTotal - delta);
  const baseAllocation = redistribute(
    baseNeeded,
    right.map((i) => base[i]),
    right.map((i) => resizeMinimum(columns[i])),
    right.map((i) => columns[i].max),
  );
  right.forEach((i, offset) => {
    base[i] = baseAllocation[offset];
    widths[i] = Math.max(base[i], columns[i].manual ?? 0);
  });
  base[index] = width;
  return result(columns, container, base, widths);
};

export const resize = (
  columns: GeometryColumn[],
  layout: Layout,
  container: number,
  index: number,
  target: number,
): { columns: GeometryColumn[]; layout: Layout } => {
  const next = columns.map((column) => ({ ...column }));
  return { columns: next, layout: resizeMutable(next, layout, container, index, target) };
};
