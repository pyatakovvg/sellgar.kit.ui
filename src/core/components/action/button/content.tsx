import React from 'react';

import { Loader4LineIcon } from '../../../../icons';

import { Badge } from '../../status/badge';
import { Animate } from '../../feedback/animate';

import cn from 'classnames';
import s from './default.module.css';

type PropsOf<T> = T extends React.ComponentType<infer P> ? P : never;

export type TButtonStyle = 'primary' | 'secondary' | 'tertiary' | 'ghost';
export type TButtonSize = 'lg' | 'md' | 'sm' | 'xs';
export type TButtonTarget = 'default' | 'destructive' | 'success' | 'info';
export type TButtonShape = 'rounded' | 'pill';
export type TButtonBadge = React.ReactElement<React.ComponentProps<typeof Badge>, typeof Badge>;

export interface IButtonViewProps {
  style?: TButtonStyle;
  size?: TButtonSize;
  target?: TButtonTarget;
  shape?: TButtonShape;
  leadIcon?: React.ReactNode;
  tailIcon?: React.ReactNode;
  badge?: TButtonBadge;
  inProcess?: boolean;
}

const useBadgeSize = (size: TButtonSize) => {
  return React.useMemo(() => {
    switch (size) {
      case 'lg':
        return 'md';
      case 'md':
      case 'sm':
        return 'sm';
      case 'xs':
        return 'xs';
    }
  }, [size]);
};

const useBadgeColor = (style: TButtonStyle, target: TButtonTarget) => {
  return React.useMemo(() => {
    const colorMap: Record<TButtonTarget, Record<TButtonStyle, PropsOf<typeof Badge>['color']>> = {
      default: {
        primary: 'white',
        secondary: 'gray',
        tertiary: 'white',
        ghost: 'gray',
      },
      destructive: {
        primary: 'white-destructive',
        secondary: 'surface-destructive',
        tertiary: 'surface-destructive',
        ghost: 'surface-destructive',
      },
      info: {
        primary: 'white-info',
        secondary: 'surface-info',
        tertiary: 'surface-info',
        ghost: 'surface-info',
      },
      success: {
        primary: 'white-success',
        secondary: 'surface-success',
        tertiary: 'surface-success',
        ghost: 'surface-success',
      },
    };

    return colorMap[target]?.[style] ?? undefined;
  }, [style, target]);
};

const useBadgeStroke = (style: TButtonStyle) => {
  return React.useMemo(() => {
    switch (style) {
      case 'primary':
        return false;
      case 'secondary':
        return true;
      case 'tertiary':
        return true;
      case 'ghost':
        return true;
    }
  }, [style]);
};

export const useButtonClassName = (
  size: TButtonSize,
  style: TButtonStyle,
  target: TButtonTarget,
  shape: TButtonShape,
) => {
  return React.useMemo(
    () =>
      cn(
        s.wrapper,
        {
          [s['size--lg']]: size === 'lg',
          [s['size--md']]: size === 'md',
          [s['size--sm']]: size === 'sm',
          [s['size--xs']]: size === 'xs',
        },
        {
          [s['style--primary']]: style === 'primary',
          [s['style--secondary']]: style === 'secondary',
          [s['style--tertiary']]: style === 'tertiary',
          [s['style--ghost']]: style === 'ghost',
        },
        {
          [s['target--info']]: target === 'info',
          [s['target--success']]: target === 'success',
          [s['target--destructive']]: target === 'destructive',
        },
        {
          [s['shape--rounded']]: shape === 'rounded',
          [s['shape--pill']]: shape === 'pill',
        },
      ),
    [size, style, target, shape],
  );
};

interface IButtonContentProps {
  size: TButtonSize;
  style: TButtonStyle;
  target: TButtonTarget;
  leadIcon?: React.ReactNode;
  tailIcon?: React.ReactNode;
  badge?: TButtonBadge;
  inProcess?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
}

export const ButtonContent: React.FC<IButtonContentProps> = ({
  size,
  style,
  target,
  leadIcon,
  tailIcon,
  badge,
  inProcess,
  disabled,
  children,
}) => {
  const badgeSize = useBadgeSize(size);
  const badgeColor = useBadgeColor(style, target);
  const badgeStroke = useBadgeStroke(style);
  const hidden = { [s['hidden']]: inProcess };

  return (
    <>
      {leadIcon && <div className={cn(s['lead-icon'], hidden)}>{leadIcon}</div>}

      {children && <div className={cn(s.text, hidden)}>{children}</div>}
      {badge && (
        <div className={cn(s.badge, hidden)}>
          {React.Children.map(badge, (child) => {
            if (React.isValidElement(child)) {
              const childElement = child as TButtonBadge;
              return React.cloneElement(childElement, {
                size: badgeSize,
                color: childElement.props.color || badgeColor,
                stroke: badgeStroke,
                disabled,
              });
            }
            return child;
          })}
        </div>
      )}
      {tailIcon && <div className={cn(s['tail-icon'], hidden)}>{tailIcon}</div>}

      {inProcess && (
        <div className={s.spinner}>
          <Animate.Spin>
            <div className={s['lead-icon']}>
              <Loader4LineIcon />
            </div>
          </Animate.Spin>
        </div>
      )}
    </>
  );
};
