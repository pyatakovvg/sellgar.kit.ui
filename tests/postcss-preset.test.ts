import { describe, expect, it } from 'vitest';
import postcss from 'postcss';

import { createRequire } from 'node:module';

import preset, { sellgarKitPostcss } from '../src/postcss/index.ts';

describe('PostCSS public preset', () => {
  it('supports CommonJS plugin loaders with the same preset', async () => {
    const plugin = createRequire(import.meta.url)('../src/postcss/index.cjs');
    const result = await postcss([plugin]).process('.button { @apply --focus-control; }', { from: undefined });
    expect(result.css).toContain(':focus-visible');
    expect(result.css).not.toMatch(/@(apply|mixin|contents)/);
  });

  it('expands focus mixins through the standard plugin creator used by Next', async () => {
    const result = await postcss([preset]).process('.field { @apply --focus-input; }', { from: undefined });
    expect(result.css).toContain('outline: var(--numbers-2) solid');
    expect(result.css).toContain(':focus');
    expect(result.css).not.toMatch(/@(apply|mixin|contents)/);
  });

  it('keeps the Vite plugin chain and compiles shared custom media', async () => {
    const result = await postcss(sellgarKitPostcss()).process('@media (--mobile) { .field { color: red; } }', { from: undefined });
    expect(result.css).not.toContain('--mobile');
    expect(result.css).toContain('color: red');
  });

  it('rejects an unresolved mixin instead of shipping broken CSS', async () => {
    await expect(postcss([preset]).process('.field { @apply --missing-mixin; }', { from: undefined })).rejects.toThrow();
  });
});
