import React from 'react';
import cn from 'classnames';

import { Scrollbar } from '../../../../core/components/layout/scrollbar';

import { useTableEnvironment, useTableSnapshot } from '../context/table-context';
import { Body } from './body';
import { Header } from './header';
import { Empty } from './empty';
import { Loading } from './loading';

import s from './default.module.scss';

interface SurfaceStyle extends React.CSSProperties {
  '--table-sticky-top': string;
}

export const Surface: React.FC = () => {
  const environment = useTableEnvironment();
  const state = useTableSnapshot();
  const empty = state.rowCount === 0 && !state.error;
  const root = React.useRef<HTMLDivElement>(null);
  const surface = React.useRef<HTMLDivElement>(null);
  const scrollHost = React.useRef<HTMLDivElement>(null);
  const probe = React.useRef<HTMLDivElement>(null);
  const [portal, setPortal] = React.useState<HTMLDivElement | null>(null);
  const wrapperClassName = cn(
    s.wrapper,
    { [s.standalone]: environment.surface === 'standalone' },
    environment.className,
  );
  const scrollerClassName = cn(s.scroller, {
    [s.internal]: !environment.scrollEnvironment && environment.scroll === 'internal',
  });
  const ScrollContainer = environment.scrollEnvironment ? 'div' : Scrollbar;
  const style: SurfaceStyle = { '--table-sticky-top': environment.stickyTop };

  React.useLayoutEffect(() => {
    if (!root.current || !surface.current || !probe.current || !scrollHost.current) return;
    return environment.browser.attach(
      root.current,
      surface.current,
      probe.current,
      scrollHost.current,
      !environment.scrollEnvironment && environment.scroll === 'internal',
      environment.scrollEnvironment,
    );
  }, [environment.browser, environment.scrollEnvironment, environment.scroll, environment.stickyTop]);

  React.useLayoutEffect(() => environment.browser.present());

  return (
    <div
      ref={root}
      className={wrapperClassName}
      style={style}
      role={empty ? undefined : 'table'}
      aria-rowcount={empty ? undefined : state.rowCount + Number(environment.hasHeader)}
      aria-colcount={empty ? undefined : state.columnCount}
      aria-owns={
        state.error || empty
          ? undefined
          : `${environment.hasHeader ? `${environment.headerId} ` : ''}${environment.headerId}-body`
      }
      aria-busy={environment.loading}
      data-table="geometry"
      data-row-count={state.rowCount}
      data-column-count={state.columnCount}
      data-visible-cells={state.rows.length * state.columns.length}
    >
      <div ref={probe} className={s.probe} aria-hidden="true" />
      <ScrollContainer
        ref={scrollHost}
        className={scrollerClassName}
        data-table-scroll={!environment.scrollEnvironment || undefined}
      >
        <div ref={surface} className={s.surface}>
          {state.error && <p role="alert">{state.error}</p>}
          {empty ? (
            <Empty />
          ) : (
            <div className={state.error ? s.failed : undefined} inert={Boolean(state.error)}>
              {!state.error && environment.hasHeader && <Header portal={portal} />}
              <Body />
            </div>
          )}
        </div>
      </ScrollContainer>
      <div ref={setPortal} data-table-header-portal="true" />
      {environment.loading !== undefined && <Loading />}
    </div>
  );
};
