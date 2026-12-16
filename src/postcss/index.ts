/// <reference types="node" />

import postcssGlobalData from '@csstools/postcss-global-data';
import postcssMixins from '@csstools/postcss-mixins';
import postcssCustomMedia from 'postcss-custom-media';
import postcssNested from 'postcss-nested';
import type { AcceptedPlugin, Plugin, PluginCreator } from 'postcss';

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface ISellgarKitPostcssOptions {
  readonly globalData?: readonly string[];
}

const UNRESOLVED_AT_RULE_PATTERN = /^(apply|contents|mixin)$/i;

const POSTCSS_ROOT = dirname(fileURLToPath(import.meta.url));

export const SELLGAR_KIT_GLOBAL_DATA: readonly string[] = [
  join(POSTCSS_ROOT, 'media.css'),
  join(POSTCSS_ROOT, 'mixins', 'shadow.css'),
  join(POSTCSS_ROOT, 'mixins', 'focus.css'),
];

const createUnresolvedAtRuleGuard = (): Plugin => ({
  postcssPlugin: 'sellgar-kit:unresolved-at-rules',
  OnceExit(root) {
    root.walkAtRules(UNRESOLVED_AT_RULE_PATTERN, (atRule) => {
      throw atRule.error(`Unresolved @${atRule.name} ${atRule.params}`.trim());
    });
  },
});

export const sellgarKitPostcss = (options: ISellgarKitPostcssOptions = {}): AcceptedPlugin[] => {
  const files = [...SELLGAR_KIT_GLOBAL_DATA, ...(options.globalData ?? [])];

  return [
    postcssGlobalData({ files }),
    postcssMixins(),
    postcssNested(),
    postcssCustomMedia(),
    createUnresolvedAtRuleGuard(),
  ];
};

const plugin: PluginCreator<ISellgarKitPostcssOptions> = (options = {}) => ({
  postcssPlugin: 'sellgar-kit:preset',
  plugins: sellgarKitPostcss(options),
});

plugin.postcss = true;

export default plugin;
