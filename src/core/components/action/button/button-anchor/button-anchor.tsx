import React from 'react';

import { ButtonContent, useButtonClassName, type IButtonViewProps } from '../content.tsx';

export interface IProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'style' | 'className' | 'target'>, IButtonViewProps {
  ref?: React.Ref<HTMLAnchorElement>;
  /** HTML-атрибут target ссылки: проп target задаёт цвет кнопки */
  htmlTarget?: React.HTMLAttributeAnchorTarget;
}

const ButtonAnchorComponent: React.FC<IProps> = ({
  ref,
  size = 'md',
  style = 'primary',
  shape = 'rounded',
  target = 'default',
  htmlTarget,
  leadIcon,
  tailIcon,
  badge,
  inProcess,
  children,
  ...props
}) => {
  const className = useButtonClassName(size, style, target, shape);

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (inProcess || props['aria-disabled'] === true || props['aria-disabled'] === 'true') {
      event.preventDefault();
      event.stopPropagation();
      return void 0;
    }
    props.onClick?.(event);
  };

  return (
    <a
      ref={ref}
      {...props}
      target={htmlTarget}
      aria-busy={inProcess ? true : props['aria-busy']}
      aria-disabled={inProcess ? true : props['aria-disabled']}
      className={className}
      onClick={handleClick}
    >
      <ButtonContent
        size={size}
        style={style}
        target={target}
        leadIcon={leadIcon}
        tailIcon={tailIcon}
        badge={badge}
        inProcess={inProcess}
      >
        {children}
      </ButtonContent>
    </a>
  );
};

export const ButtonAnchor = Object.assign(ButtonAnchorComponent, { tagName: 'a' as const });
