// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { useColumnRef } from '../use-column-ref.hook';

import type { TableColumnRef } from '../../runtime/columns/reference/column-reference';

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true));
afterEach(() => vi.unstubAllGlobals());

it('keeps one opaque reference per mounted component across StrictMode and rerenders', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const seen = new Map<string, TableColumnRef[]>();
  const Probe = ({ name }: { name: string }) => {
    const ref = useColumnRef();
    seen.set(name, [...(seen.get(name) ?? []), ref]);
    return null;
  };
  const view = (
    <React.StrictMode>
      <Probe name="first" />
      <Probe name="second" />
    </React.StrictMode>
  );
  try {
    await act(() => root.render(view));
    await act(() =>
      root.render(
        <React.StrictMode>
          <Probe name="first" />
          <Probe name="second" />
        </React.StrictMode>,
      ),
    );
    expect(new Set(seen.get('first')).size).toBe(1);
    expect(new Set(seen.get('second')).size).toBe(1);
    expect(seen.get('first')![0]).not.toBe(seen.get('second')![0]);
    expect(Object.keys(seen.get('first')![0])).toEqual([]);
    const previous = seen.get('first')![0];
    await act(() => root.render(null));
    await act(() => root.render(<Probe name="first" />));
    expect(seen.get('first')!.at(-1)).not.toBe(previous);
  } finally {
    await act(() => root.unmount());
    host.remove();
  }
});
