import fs from 'fs/promises';

async function run() {
  let light = JSON.parse(await fs.readFile('light.json', { encoding: 'utf8' }));
  let dark = JSON.parse(await fs.readFile('dark.json', { encoding: 'utf8' }));

  const colors = getPath(light, [], light, dark);

  const resultColors = {};
  colors.flat(10).forEach((color) => {
    if (color.name.startsWith('semantic')) return;
    const name = fixFigmaTypo(toVariableName(color.name));

    resultColors[name] = {
      light: color.light,
      dark: color.dark,
    };
  });
  await fs.writeFile(
    'palette.css',
    `:root {\n${Object.keys(variables)
      .map((key) => `\t${key}: ${variables[key]};`)
      .join('\n')}\n}`,
  );
  await fs.writeFile(
    'colors.css',
    `:root {\n${Object.keys(resultColors)
      .map((key) => `\t--${key}: ${resultColors[key]?.light};`)
      .join('\n')}\n}\n:root[data-theme="dark"] {\n${Object.keys(resultColors)
      .map((key) => `\t--${key}: ${resultColors[key]?.dark};`)
      .join('\n')}\n}\n`,
  );
}

const variables = {};

const FIGMA_TYPOS = {
  'background-badge-purple-dsiabled': 'background-badge-purple-disabled',
  'background-icon-succsess': 'background-icon-success',
  'background-overlay-backdrop-backdrop': 'background-overlay-backdrop',
};

function fixFigmaTypo(name) {
  return FIGMA_TYPOS[name] ?? name;
}

function getPath(current, path, light, dark) {
  const colors = [];
  for (let key in current) {
    if (key.startsWith('$')) continue;

    const nextPath = [...path, key];
    const node = current[key];

    if (node && typeof node === 'object' && '$type' in node) {
      colors.push({
        name: getColorName(nextPath),
        light: getColor(nextPath, light),
        dark: getColor(nextPath, dark),
      });
    } else if (node && typeof node === 'object') {
      colors.push(getPath(current[key], nextPath, light, dark));
    }
  }
  return colors;
}

function objectByPath(obj, path) {
  return path.reduce((o, k) => o?.[k], obj);
}

function getColorName(path) {
  return path.join('-').toLowerCase();
}

function figmaToRgba(value, alphaPrecision = 3) {
  const [r, g, b] = value.components.map((c) => Math.round(c * 255));

  const a = Number(value.alpha.toFixed(alphaPrecision));

  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function getColorValue(value, tokens) {
  if (typeof value === 'string' && value.startsWith('{')) {
    const path = value.slice(1, -1).split('.');
    return getColor(path, tokens);
  }
  if (value.alpha !== 1) {
    return figmaToRgba(value);
  }
  return value.hex;
}

function toVariableName(name) {
  return name?.replaceAll('/', '-').replaceAll(' ', '-').replaceAll(/-+/g, '-').toLowerCase();
}

function getColor(path, tokens) {
  const value = objectByPath(tokens, path)?.['$value'];
  const variable = objectByPath(tokens, path)?.['$extensions']?.['com.figma.aliasData']?.targetVariableName;
  const variableName = variable ? `--${toVariableName(variable)}` : null;

  if (variableName) {
    variables[variableName] = value ? getColorValue(value, tokens) : null;
  }

  return variableName ? `var(${variableName})` : value ? getColorValue(value, tokens) : null;
}

run();
