import React from 'react';

import { Badge } from '../../status/badge';

import cn from 'classnames';
import s from './default.module.css';

interface IButtonLinkViewProps {
  size?: 'md' | 'sm' | 'xs';
  target?: 'default' | 'destructive' | 'success' | 'info';
  leadIcon?: React.ReactNode;
  leadIconSizing?: 'fixed' | 'content';
  tailIcon?: React.ReactNode;
  badge?: React.ReactElement<React.ComponentProps<typeof Badge>, typeof Badge>;
}

export interface IProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'className'>, IButtonLinkViewProps {
  ref?: React.Ref<HTMLButtonElement>;
}

export interface IAnchorProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'style' | 'className' | 'target'>, IButtonLinkViewProps {
  ref?: React.Ref<HTMLAnchorElement>;
  /** HTML-атрибут target ссылки: проп target задаёт цвет кнопки */
  htmlTarget?: React.HTMLAttributeAnchorTarget;
}

const useBadgeSize = (size: IProps['size']) => {
  return React.useMemo(() => {
    switch (size) {
      case 'md':
        return 'md';
      case 'sm':
        return 'sm';
      case 'xs':
        return 'xs';
    }
  }, [size]);
};

const useBadgeColor = (target: IProps['target']) => {
  return React.useMemo(() => {
    switch (target) {
      case 'default':
        return 'gray';
      case 'destructive':
        return 'red';
      case 'info':
        return 'blue';
      case 'success':
        return 'green';
    }
  }, [target]);
};

const useButtonLinkClassName = (
  size: IButtonLinkViewProps['size'],
  target: IButtonLinkViewProps['target'],
  leadIconSizing: IButtonLinkViewProps['leadIconSizing'],
) =>
  React.useMemo(
    () =>
      cn(
        s.wrapper,
        {
          [s['size--md']]: size === 'md',
          [s['size--sm']]: size === 'sm',
          [s['size--xs']]: size === 'xs',
          [s['lead-icon-sizing--content']]: leadIconSizing === 'content',
        },
        {
          [s['target--info']]: target === 'info',
          [s['target--success']]: target === 'success',
          [s['target--destructive']]: target === 'destructive',
        },
      ),
    [size, target, leadIconSizing],
  );

const ButtonLinkContent: React.FC<
  React.PropsWithChildren<
    Required<Pick<IButtonLinkViewProps, 'size' | 'target'>> & IButtonLinkViewProps & { disabled?: boolean }
  >
> = ({ size, target, leadIcon, tailIcon, badge, disabled, children }) => {
  const badgeSize = useBadgeSize(size);
  const badgeColor = useBadgeColor(target);

  return (
    <>
      {leadIcon && <div className={s['lead-icon']}>{leadIcon}</div>}

      {children && <div className={s.text}>{children}</div>}
      {badge && (
        <div className={s.badge}>
          {React.Children.map(badge, (child) => {
            if (React.isValidElement(child)) {
              const childElement = child as React.ReactElement<React.ComponentProps<typeof Badge>, typeof Badge>;
              return React.cloneElement(childElement, {
                size: badgeSize,
                color: badgeColor,
                stroke: true,
                disabled,
              });
            }
            return child;
          })}
        </div>
      )}
      {tailIcon && <div className={s['tail-icon']}>{tailIcon}</div>}
    </>
  );
};

const ButtonLinkComponent: React.FC<IProps> = ({
  ref,
  size = 'md',
  target = 'default',
  leadIcon,
  leadIconSizing = 'fixed',
  tailIcon,
  badge,
  children,
  ...props
}) => {
  const className = useButtonLinkClassName(size, target, leadIconSizing);

  return (
    <button ref={ref} {...props} className={className}>
      <ButtonLinkContent
        size={size}
        target={target}
        leadIcon={leadIcon}
        tailIcon={tailIcon}
        badge={badge}
        disabled={props.disabled}
      >
        {children}
      </ButtonLinkContent>
    </button>
  );
};

const ButtonLinkAnchorComponent: React.FC<IAnchorProps> = ({
  ref,
  size = 'md',
  target = 'default',
  htmlTarget,
  leadIcon,
  leadIconSizing = 'fixed',
  tailIcon,
  badge,
  children,
  ...props
}) => {
  const className = useButtonLinkClassName(size, target, leadIconSizing);

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (props['aria-disabled'] === true || props['aria-disabled'] === 'true') {
      event.preventDefault();
      event.stopPropagation();
      return void 0;
    }
    props.onClick?.(event);
  };

  return (
    <a ref={ref} {...props} target={htmlTarget} className={className} onClick={handleClick}>
      <ButtonLinkContent size={size} target={target} leadIcon={leadIcon} tailIcon={tailIcon} badge={badge}>
        {children}
      </ButtonLinkContent>
    </a>
  );
};

const ButtonLinkAnchor = Object.assign(ButtonLinkAnchorComponent, { tagName: 'a' as const });

type TButtonLink = typeof ButtonLinkComponent & {
  Anchor: typeof ButtonLinkAnchor;
};

export const ButtonLink: TButtonLink = Object.assign(ButtonLinkComponent, {
  Anchor: ButtonLinkAnchor,
});
