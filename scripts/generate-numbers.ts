import { writeFileSync } from 'node:fs';

interface INumbersTheme {
  readonly fileName: string;
  readonly media?: string;
  readonly viewportWidthPx?: number;
}

const MAX_NUMBER = 3000;
const FRACTION_DIGITS = 10;
const FRACTIONS: readonly number[] = [0.1, 0.2, 0.3, 0.5, 0.6, 1.5, 1.6, 1.7, 2.2];

const THEMES: readonly INumbersTheme[] = [
  { fileName: 'numbers.css' },
  {
    fileName: 'numbers.mobile.css',
    media: '(max-width: 767px)',
    viewportWidthPx: 420,
  },
  {
    fileName: 'numbers.full-hd.desktop.css',
    media: 'screen and (min-width: 768px) and (max-width: 1440px)',
    viewportWidthPx: 1440,
  },
  {
    fileName: 'numbers.4k.desktop.css',
    media: 'screen and (min-width: 1441px)',
    viewportWidthPx: 1750,
  },
];

const NUMBERS_URL = new URL('../src/theme/numbers/', import.meta.url);

const formatValue = (px: number, viewportWidthPx?: number): string => {
  if (viewportWidthPx === void 0) {
    return `${px}px`;
  }

  const vw = Number(((px / viewportWidthPx) * 100).toFixed(FRACTION_DIGITS));

  return `${vw}vw`;
};

const createDeclarations = (viewportWidthPx?: number): string[] => {
  const declarations: string[] = [];

  for (const fraction of FRACTIONS) {
    const name = String(fraction).replace('.', '_');

    declarations.push(`--numbers-${name}: ${formatValue(fraction, viewportWidthPx)};`);
  }

  for (let index = 0; index <= MAX_NUMBER; index++) {
    declarations.push(`--numbers-${index}: ${formatValue(index, viewportWidthPx)};`);
  }

  return declarations;
};

export const createNumbersSource = (theme: INumbersTheme): string => {
  const declarations = createDeclarations(theme.viewportWidthPx);

  if (theme.media === void 0) {
    const body = declarations.map((line) => `  ${line}`).join('\n');

    return `:root {\n${body}\n}\n`;
  }

  const body = declarations.map((line) => `    ${line}`).join('\n');

  return `@media ${theme.media} {\n  :root {\n${body}\n  }\n}\n`;
};

for (const theme of THEMES) {
  writeFileSync(new URL(theme.fileName, NUMBERS_URL), createNumbersSource(theme));
}
