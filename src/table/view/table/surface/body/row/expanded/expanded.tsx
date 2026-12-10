import React from 'react';

import { ScrollContext, useTableEnvironment } from '../../../../context/table-context';
import { ExpandedContent } from '../../../../../../runtime/browser/expanded-content/expanded-content';
import { useTableRow } from '../context/row-context';

import s from './default.module.scss';

export const Expanded: React.FC = () => {
  const environment = useTableEnvironment();
  const row = useTableRow();
  const root = React.useRef<HTMLDivElement>(null);
  const [content] = React.useState(() => new ExpandedContent());
  React.useLayoutEffect(
    () => (root.current ? environment.browser.observeExpanded(root.current, row.id, content) : undefined),
    [environment.browser, row.id, content],
  );

  return (
    <div ref={root} className={s.wrapper} data-table-expanded={row.id}>
      <ScrollContext.Provider value={environment.browser.scrollEnvironment}>
        {environment.renderExpanded(row.id)}
      </ScrollContext.Provider>
    </div>
  );
};
