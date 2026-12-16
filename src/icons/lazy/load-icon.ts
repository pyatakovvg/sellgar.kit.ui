import type React from 'react';

import { ICON_LOADERS } from './generated/icon-loaders.ts';

export type TIconComponent = React.FC<React.SVGProps<SVGSVGElement>>;

type TIconModule = Readonly<Record<string, TIconComponent>>;
type TIconModuleLoader = () => Promise<TIconModule>;

const LOADERS: ReadonlyMap<string, TIconModuleLoader> = new Map(Object.entries(ICON_LOADERS));

const createComponentName = (file: string): string => {
  const words = file.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1));

  return `${words.join('')}Icon`;
};

export const hasIcon = (file: string): boolean => LOADERS.has(file);

export const loadIconComponent = async (file: string): Promise<TIconComponent | null> => {
  const loader = LOADERS.get(file);

  if (loader === void 0) {
    return null;
  }

  const iconModule = await loader();

  return iconModule[createComponentName(file)] ?? null;
};
