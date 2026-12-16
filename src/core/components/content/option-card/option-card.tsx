import React from 'react';
import cn from 'classnames';

import css from './option-card.module.css';
import { Typography } from '../typography';
import { RovingFocus } from '../../../systems';

type Props = {
  title: React.ReactNode;
  description?: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: (event: React.MouseEvent) => void;
  tabIndex?: number;
};

type TCardProps = Props &
  Pick<React.HTMLAttributes<HTMLDivElement>, 'role' | 'aria-checked'> & {
    ref?: React.Ref<HTMLDivElement>;
  };

const ACTIVATION_KEYS = ['Enter', ' '];

const Card: React.FC<TCardProps> = ({ active, description, onClick, disabled, title, tabIndex, ...props }) => {
  const handleClick = (event: React.MouseEvent) => {
    if (!disabled && onClick) onClick(event);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || !ACTIVATION_KEYS.includes(event.key)) return;

    event.preventDefault();
    event.currentTarget.click();
  };

  return (
    <div
      {...props}
      className={cn(css.wrapper, active && css.selected, disabled && css.disabled)}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={disabled ? undefined : tabIndex || 0}
      aria-disabled={disabled || undefined}
    >
      <Typography size={'body-s'} weight={'bold'}>
        <div className={css.title}>{title}</div>
      </Typography>
      <Typography size={'caption-s'}>
        <div className={css.description}>{description}</div>
      </Typography>
    </div>
  );
};

const OptionCardComponent: React.FC<Props> = Card;

type SelectorProps = {
  value?: string;
  onChange: (value: string) => void;
};

interface IContext {
  value?: string;
  onChange?: (value: string) => void;
}

const SelectorContext = React.createContext<IContext>({});

const Selector: React.FC<React.PropsWithChildren<SelectorProps>> = ({ value, onChange, children }) => {
  return (
    <SelectorContext.Provider value={{ value, onChange }}>
      <RovingFocus orientation={'vertical'} className={css.selector} role={'radiogroup'}>
        {children}
      </RovingFocus>
    </SelectorContext.Provider>
  );
};

type OptionProps = {
  value: string;
} & Props;

const Option: React.FC<OptionProps> = ({ value, onClick, ...props }) => {
  const { onChange, value: controlValue } = React.useContext(SelectorContext);
  const active = value === controlValue;

  const handleClick = React.useCallback(
    (event: React.MouseEvent) => {
      if (onClick) onClick(event);
      if (onChange) onChange(value);
    },
    [onClick, onChange, value],
  );

  return (
    <RovingFocus.Item>
      {({ ref }) => (
        <Card {...props} ref={props.disabled ? undefined : ref} role={'radio'} aria-checked={active} onClick={handleClick} active={active} />
      )}
    </RovingFocus.Item>
  );
};

type TOptionCard = typeof OptionCardComponent & {
  Selector: typeof Selector;
  Option: typeof Option;
};

export const OptionCard: TOptionCard = Object.assign(OptionCardComponent, {
  Selector,
  Option,
});
