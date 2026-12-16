import React from 'react';

import { getLoadedIcon, loadIcon } from './icon-registry.ts';
import { iconName, type TIconName } from './icon.types.ts';

import cn from 'classnames';
import css from './icon.module.css';

interface IProps {
  className?: string;
  icon: TIconName;
}

const IconPlaceholder: React.FC<IProps> = (props) => {
  return <span className={cn(css.placeholder, props.className)} aria-hidden="true" />;
};

const IconView: React.FC<IProps> = (props) => {
  const Component = getLoadedIcon(props.icon) ?? React.use(loadIcon(props.icon));

  if (Component === null) {
    return <IconPlaceholder {...props} />;
  }

  return <Component className={props.className} />;
};

export const IconComponent: React.FC<IProps> = (props) => {
  return (
    <React.Suspense fallback={<IconPlaceholder {...props} />}>
      <IconView {...props} />
    </React.Suspense>
  );
};

const preload = (icon: TIconName): void => {
  void loadIcon(icon);
};

type TIcon = typeof IconComponent & typeof iconName & { preload: typeof preload };

export const Icon: TIcon = Object.assign(IconComponent, { ...iconName, preload });
