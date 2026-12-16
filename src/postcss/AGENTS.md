# AGENTS.md

## AGENTS узла

Путь: `src/postcss`

## Что это

PostCSS-пресет `@sellgar/kit/postcss` и единственное место описания общих CSS-миксинов и `@custom-media` для кита и проектов, которые его используют.

## Как реализован

- `index.ts` — `sellgarKitPostcss(options)` возвращает цепочку плагинов: `@csstools/postcss-global-data` → `@csstools/postcss-mixins` → `postcss-nested` → `postcss-custom-media` → проверка нераскрытых `@apply`/`@mixin`/`@contents`.
- `media.css` — `@custom-media`: `--mobile`, `--tablet`, `--desktop`, `--large-desktop`, `--hover`, `--reduced-motion`.
- `mixins/shadow.css` — `--shadow-xs`, `--shadow-lg`.
- `mixins/focus.css` — стили фокуса, `outline` толщиной `--numbers-2` (вне фокуса — прозрачный, чтобы `transition` на всех свойствах не мигал цветом `currentColor`), цвет по умолчанию `--shadow-primary`, для ошибки `--shadow-light-desctructive`:
  - `--focus-input(--color)` — поля, куда печатают (текст, числа, даты, телефон, OTP): `:focus` самого поля или обёртки, внутри которой в фокусе `input`/`textarea`, без отступа;
  - `--focus-control(--color, --offset)` — кнопки и прочие фокусируемые элементы: `:focus-within`, но только для видимого фокуса (`:focus-visible` у самого элемента или вложенного), чтобы клик мышью не включал кольцо; `outline-offset` по умолчанию `--numbers-2`;
  - `--focus-outline-rest(--offset)` — прозрачный `outline` без фокуса; ставится на тот же элемент рядом с `--focus-outline`, иначе `transition` мигает цветом текста;
  - `--focus-outline(--color, --offset)` — те же свойства без селектора, для фокуса через соседний скрытый `input`, классы состояния или `[data-focus-visible]`, и для контейнеров, где `:focus-within` сработал бы от вложенных элементов.
- Файлы из `media.css` и `mixins/*.css` подмешиваются в каждый обрабатываемый CSS-файл и удаляются из результата, поэтому определения не попадают в бандл.
- Внутренние общие стили таблицы подключаются через CSS Modules `composes` (`styles/measurement.module.css`). Consumer не настраивает внутренние файлы кита.

## Public API и локальные файлы

- `sellgarKitPostcss`, `ISellgarKitPostcssOptions`, `SELLGAR_KIT_GLOBAL_DATA`.
- Сборка кладёт пресет в `dist/postcss/index.js`, а `media.css` и `mixins/*.css` рядом с ним; пути считаются от `import.meta.url`.
- Имена миксинов и `@custom-media` — public API: переименование ломает стили проектов.

## Правила изменений

- Новый CSS-файл с миксинами добавлять в `SELLGAR_KIT_GLOBAL_DATA` и в `postcssCssAssets` в `vite.config.ts`.
- Определения писать только в `.css`: Sass запрещает имена миксинов на `--`.
- Аргументы миксинов превращаются в CSS-переменные, поэтому использовать их можно только в значениях свойств, не в `@media` и не в селекторах.

## Риски и точки внимания

- `@csstools/postcss-mixins` реализует черновик CSS Mixins 1; версии зафиксированы точно, обновлять осознанно.
- Consumer с `css.transformer: 'lightningcss'` не запускает PostCSS, и `@apply` останется в CSS без ошибки от lightningcss.

## Проверка

- `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false`.
- `yarn build` в `library/kit` и проверка `dist/postcss`.

- `index.cjs` — CommonJS-вход для загрузчиков PostCSS через `require`, использует тот же default export. В сборке ссылка меняется на соседний `index.js`.
- Default export — стандартный PostCSS plugin creator для строковой конфигурации Next.js; именованный `sellgarKitPostcss` остаётся массивом плагинов для Vite.
