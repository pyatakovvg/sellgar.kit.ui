// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import postcss from 'postcss';

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { sellgarKitPostcss } from '../src/postcss/index';

afterEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
});

it('shares parent row tracks across grouped columns while keeping measurement cells independent', async () => {
  const path = resolve('src/table/view/table/surface/body/row/line/cell/default.module.css');
  const result = await postcss(sellgarKitPostcss()).process(await readFile(path, 'utf8'), { from: path });
  const style = document.createElement('style');
  style.textContent = result.css;
  document.head.append(style);
  document.body.innerHTML = `
    <div class="wrapper"><div class="content">Ordinary cell</div></div>
    <div class="wrapper subrows align--right"><div>First group</div><div>Second group</div></div>
    <div class="wrapper subrows" data-table-measurement><div>Measured entry</div></div>`;

  const [ordinary, grouped, measurement] = [...document.body.children].map((cell) => getComputedStyle(cell));
  expect(ordinary.display).toBe('flex');
  expect(grouped.display).toBe('grid');
  expect(grouped.gridTemplateRows).toBe('subgrid');
  expect(grouped.alignItems).toBe('stretch');
  expect(measurement.display).toBe('block');
  expect(measurement.gridTemplateRows).toBe('none');
});
