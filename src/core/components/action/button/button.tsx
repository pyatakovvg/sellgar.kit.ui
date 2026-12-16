import React from 'react';

import { ButtonIcon } from './button-icon';
import { ButtonAnchor } from './button-anchor';
import { ButtonContent, useButtonClassName, type IButtonViewProps } from './content.tsx';

export interface IProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'className'>, IButtonViewProps {
  ref?: React.Ref<HTMLButtonElement>;
}

export const ButtonComponent: React.FC<IProps> = ({
  ref,
  size = 'md',
  style = 'primary',
  shape = 'rounded',
  target = 'default',
  leadIcon,
  tailIcon,
  badge,
  inProcess,
  children,
  ...props
}) => {
  const classNameButton = useButtonClassName(size, style, target, shape);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (inProcess) {
      event.preventDefault();
      event.stopPropagation();
      return void 0;
    }
    props.onClick?.(event);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (inProcess) {
      event.preventDefault();
      event.stopPropagation();
      return void 0;
    }
    props.onKeyDown?.(event);
  };

  const handleMouseDown = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (inProcess) {
      event.preventDefault();
      event.stopPropagation();
      return void 0;
    }
    props.onMouseDown?.(event);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (inProcess) {
      event.preventDefault();
      event.stopPropagation();
      return void 0;
    }
    props.onPointerDown?.(event);
  };

  const ariaBusy = inProcess ? true : props['aria-busy'];
  const ariaDisabled = inProcess ? true : props['aria-disabled'];

  return (
    <button
      ref={ref}
      {...props}
      aria-busy={ariaBusy}
      aria-disabled={ariaDisabled}
      className={classNameButton}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onMouseDown={handleMouseDown}
      onPointerDown={handlePointerDown}
    >
      <ButtonContent
        size={size}
        style={style}
        target={target}
        leadIcon={leadIcon}
        tailIcon={tailIcon}
        badge={badge}
        inProcess={inProcess}
        disabled={props.disabled}
      >
        {children}
      </ButtonContent>
    </button>
  );
};

type TButton = typeof ButtonComponent & {
  Icon: typeof ButtonIcon;
  Anchor: typeof ButtonAnchor;
};

export const Button: TButton = Object.assign(ButtonComponent, {
  Icon: ButtonIcon,
  Anchor: ButtonAnchor,
});
