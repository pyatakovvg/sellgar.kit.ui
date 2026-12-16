import React from 'react';

import { OptionPresentation } from './presentation';
import { Toggle } from '../../controls/toggle';
import { Badge } from '../../status/badge';

import cn from 'classnames';
import s from './default.module.css';

export interface IProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'className'> {
  leadIcon?: React.ReactNode;
  tailIcon?: React.ReactNode;
  active?: boolean;
  hovered?: boolean;
  focused?: boolean;
  disabled?: boolean;
  label: React.ReactNode;
  caption?: React.ReactNode;
  badge?: React.ReactElement<React.ComponentProps<typeof Badge>, typeof Badge>;
  toggle?: boolean;
  onToggleChange?: React.ChangeEventHandler<HTMLInputElement>;
  expandable?: boolean;
}

const OptionComponent: React.FC<IProps> = ({
  active,
  badge,
  caption,
  disabled,
  expandable,
  focused,
  hovered,
  label,
  leadIcon,
  onToggleChange,
  tailIcon,
  toggle,
  ...props
}) => {
  const className = React.useMemo(
    () =>
      cn(s.wrapper, {
        [s.active]: active,
        [s.hovered]: hovered,
        [s.focused]: focused,
        [s.disabled]: disabled,
      }),
    [active, disabled, focused, hovered],
  );
  const handleToggleEvent = React.useCallback((event: React.SyntheticEvent) => {
    event.stopPropagation();
  }, []);
  const toggleSlot =
    toggle !== undefined ? (
      <div onClick={handleToggleEvent} onKeyDown={handleToggleEvent}>
        <Toggle
          size={'sm'}
          checked={toggle}
          disabled={disabled}
          readOnly={!onToggleChange}
          tabIndex={onToggleChange ? void 0 : -1}
          onChange={onToggleChange}
        />
      </div>
    ) : null;

  return (
    <div {...props} aria-disabled={disabled || props['aria-disabled']} className={className}>
      <OptionPresentation
        badge={badge}
        caption={caption}
        disabled={disabled}
        expandable={expandable}
        isToggleReadonly={!onToggleChange}
        label={label}
        leadIcon={leadIcon}
        tailIcon={tailIcon}
        toggleSlot={toggleSlot}
      />
    </div>
  );
};

export const Option = Object.assign(OptionComponent, {
  Presentation: OptionPresentation,
});
