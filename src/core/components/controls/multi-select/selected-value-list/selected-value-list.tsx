import React from 'react';

import { CloseCircleFillIcon } from '../../../../../icons';

import { Badge } from '../../../status/badge';

import s from './selected-value-list.module.css';

import type { IMultiSelectOverflowRenderProps, IMultiSelectSelectedOptionRenderProps } from '../multi-select.props.tsx';

interface IProps<TOption extends Record<string, any>, K extends keyof TOption> {
  disabled: boolean;
  maxVisibleOptions: number;
  optionKey: K;
  optionValue: K;
  options: readonly TOption[];
  renderOverflow?(hiddenOptions: readonly TOption[], props: IMultiSelectOverflowRenderProps<TOption>): React.ReactNode;
  templateValue?(option: TOption): React.ReactNode;
  renderBadge?(option: TOption, onRemove: () => void): React.ReactNode;
  renderSelectedOption?(option: TOption, props: IMultiSelectSelectedOptionRenderProps): React.ReactNode;
  onRemove(value: TOption[K]): void;
}

const renderDefaultOverflow = <TOption extends Record<string, any>>(
  props: IMultiSelectOverflowRenderProps<TOption>,
): React.ReactNode => {
  return <Badge color="gray" size="sm" label={`+ ещё ${props.hiddenCount}`} />;
};

const renderDefaultSelectedOption = <TOption extends Record<string, any>, K extends keyof TOption>(
  option: TOption,
  optionValue: K,
  props: IMultiSelectSelectedOptionRenderProps,
  templateValue?: (option: TOption) => React.ReactNode,
): React.ReactNode => {
  return (
    <Badge
      color="blue"
      disabled={props.disabled}
      size="sm"
      label={String(templateValue ? templateValue(option) : option[optionValue])}
      tailIcon={
        props.removable ? (
          <CloseCircleFillIcon
            onClick={(event) => {
              event.stopPropagation();
              props.onRemove();
            }}
          />
        ) : (
          void 0
        )
      }
    />
  );
};

export const SelectedValueList = <TOption extends Record<string, any>, K extends keyof TOption>({
  disabled,
  maxVisibleOptions,
  optionKey,
  optionValue,
  options,
  renderOverflow,
  renderSelectedOption,
  renderBadge,
  templateValue,
  onRemove,
}: IProps<TOption, K>): React.ReactElement => {
  const visibleOptions = React.useMemo(() => {
    return options.slice(0, maxVisibleOptions);
  }, [maxVisibleOptions, options]);

  const hiddenOptions = React.useMemo(() => {
    return options.slice(maxVisibleOptions);
  }, [maxVisibleOptions, options]);

  const overflowProps: IMultiSelectOverflowRenderProps<TOption> = {
    disabled,
    hiddenCount: hiddenOptions.length,
    hiddenOptions,
  };
  const renderOverflowNode = (): React.ReactNode => {
    if (hiddenOptions.length === 0) {
      return null;
    }

    if (renderOverflow) {
      return renderOverflow(hiddenOptions, overflowProps);
    }

    return renderDefaultOverflow(overflowProps);
  };
  const renderSelectedOptionNode = (option: TOption, props: IMultiSelectSelectedOptionRenderProps): React.ReactNode => {
    if (renderSelectedOption) {
      return renderSelectedOption(option, props);
    }

    if (renderBadge) return renderBadge(option, props.onRemove);

    return renderDefaultSelectedOption(option, optionValue, props, templateValue);
  };

  return (
    <div className={s.wrapper}>
      {visibleOptions.map((option) => {
        const selectedOptionProps: IMultiSelectSelectedOptionRenderProps = {
          disabled,
          removable: !disabled,
          selected: true,
          onRemove: () => {
            if (!disabled) {
              onRemove(option[optionKey]);
            }
          },
        };

        return (
          <div key={String(option[optionKey])} className={s.item}>
            {renderSelectedOptionNode(option, selectedOptionProps)}
          </div>
        );
      })}

      {hiddenOptions.length > 0 && <div className={s.overflow}>{renderOverflowNode()}</div>}
    </div>
  );
};
