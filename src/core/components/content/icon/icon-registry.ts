import type { TIconComponent } from '../../../../icons/lazy';

import type { TIconName } from './icon.types.ts';

const components = new Map<TIconName, TIconComponent>();
const requests = new Map<TIconName, Promise<TIconComponent | null>>();

const requestIcon = async (name: TIconName): Promise<TIconComponent | null> => {
  try {
    const { loadIconComponent } = await import('../../../../icons/lazy');
    const component = await loadIconComponent(name);

    if (component === null) {
      console.warn(`Icon "${name}" is not found.`);
      return null;
    }

    components.set(name, component);

    return component;
  } catch (error) {
    requests.delete(name);
    console.warn(`Icon "${name}" failed to load.`, error);

    return null;
  }
};

export const getLoadedIcon = (name: TIconName): TIconComponent | null => {
  return components.get(name) ?? null;
};

export const loadIcon = (name: TIconName): Promise<TIconComponent | null> => {
  const request = requests.get(name);

  if (request !== void 0) {
    return request;
  }

  const nextRequest = requestIcon(name);

  requests.set(name, nextRequest);

  return nextRequest;
};
