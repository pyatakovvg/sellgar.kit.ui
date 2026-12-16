import { readFileSync, writeFileSync } from 'node:fs';

const EXPORT_PATTERN = /^export \{ \w+ \} from '\.\/generated\/([\w-]+)\.icon';?$/;

const ICONS_INDEX_URL = new URL('../src/icons/index.ts', import.meta.url);
const LOADERS_URL = new URL('../src/icons/lazy/generated/icon-loaders.ts', import.meta.url);

const readIconFiles = (iconsIndexSource: string): string[] => {
  const files: string[] = [];

  for (const rawLine of iconsIndexSource.split('\n')) {
    const line = rawLine.trim();

    if (!line.startsWith('export ')) {
      continue;
    }

    const file = EXPORT_PATTERN.exec(line)?.[1];

    if (file === void 0) {
      throw new Error(`Unsupported icons export: ${line}`);
    }

    files.push(file);
  }

  return files;
};

export const createIconLoadersSource = (iconsIndexSource: string): string => {
  const lines = ['export const ICON_LOADERS = {'];

  for (const file of readIconFiles(iconsIndexSource)) {
    lines.push(`  '${file}': () => import('../../generated/${file}.icon'),`);
  }

  lines.push('};', '');

  return lines.join('\n');
};

const isMainModule = process.argv[1] !== void 0 && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/'));

if (isMainModule) {
  const source = createIconLoadersSource(readFileSync(ICONS_INDEX_URL, 'utf8'));

  writeFileSync(LOADERS_URL, source);
}
