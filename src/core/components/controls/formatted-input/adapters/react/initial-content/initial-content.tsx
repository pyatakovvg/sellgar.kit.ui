import cn from 'classnames';
import React from 'react';

import type { IFormattedInputBrowserClassNames } from '../../../browser';
import { FormattedInputSelection } from '../../../core';
import type { IFormattedInputPlugin } from '../../../plugins';
import { FormattedInputPluginPipeline, FormattedInputPluginProjection } from '../../../plugins';

interface IInitialContentProps {
  classNames: IFormattedInputBrowserClassNames;
  placeholder?: string;
  plugins?: readonly IFormattedInputPlugin[];
  value: string;
}

export const InitialContent: React.FC<IInitialContentProps> = ({ classNames, placeholder, plugins, value }) => {
  const pipeline = new FormattedInputPluginPipeline(plugins);
  const projection = new FormattedInputPluginProjection();
  const state = projection.createState(pipeline, value, FormattedInputSelection.collapsed(value.length));
  const model = projection.build(pipeline, state);

  return (
    <span className={classNames.display}>
      <span className={classNames.symbolLayer}>
        {model.displayValue.length === 0 ? (
          placeholder ? (
            <span className={classNames.placeholder}>{placeholder}</span>
          ) : null
        ) : (
          model.lines.map((line) => (
            <span key={line.key} className={classNames.line} data-formatted-input-line-key={line.key}>
              {line.symbols.map((box) => {
                const tokenClassName = cn(classNames.token, box.className);
                const style = { ...box.style.cssVars, ...box.style.inlineStyle };

                return (
                  <span
                    key={box.key}
                    className={tokenClassName}
                    data-formatted-input-symbol-role={box.role}
                    data-formatted-input-visual-offset={box.visualOffset}
                    data-formatted-input-editable={String(box.editable)}
                    data-formatted-input-active={String(box.active)}
                    data-formatted-input-raw-offset={box.rawOffset ?? undefined}
                    {...box.dataAttrs}
                    style={style}
                  >
                    {box.text}
                  </span>
                );
              })}
            </span>
          ))
        )}
      </span>
    </span>
  );
};
