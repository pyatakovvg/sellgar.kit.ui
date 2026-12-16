# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/content/icon`.

## Что это

`Icon` — компонент в срезе `core/components`.

## Назначение

Primitive, который по имени из `iconName` лениво загружает React-иконку из `src/icons` и рисует её.

## Граница ответственности

- Отвечает за поведение и разметку, которые реализованы в собственном source каталога.
- Не должен брать на себя ответственность соседних слоёв: primitives не владеют lifecycle, compositions не становятся runtime interaction без отдельного решения, interactions не превращаются в feature runtime.
- Дочерние части каталога считаются implementation details, если они не экспортированы через parent public API.
- Дочерних компонентных узлов нет.

## Как реализован

- Public/local entrypoint: `src/core/components/content/icon/index.ts`.
- Source: `src/core/components/content/icon/icon.tsx`.
- `icon-registry.ts` — кэш загруженных компонентов и промисов. Срез `icons/lazy` подгружается через `import()` при первом запросе, поэтому карта загрузчиков не попадает в стартовый чанк.
- `icon.tsx` — `IconView` берёт компонент из кэша или через `React.use(loadIcon(...))` внутри собственного `React.Suspense`; fallback — `span` 1em × 1em (`icon.module.css`).
- `Icon.preload(name)` запускает загрузку заранее.
- Собственных child nodes нет.
- Использует memoized derivation/callbacks; зависимости hooks должны оставаться точными.
- Имеет compound/static API через `Object.assign`; static members являются частью consumer contract.
- Имеет callback props; порядок вызовов и disabled guards являются частью поведения.

## Public API и локальные файлы

- `export { Icon } from './icon.tsx';`
- `export { iconName, type TIconName } from './icon.types.ts';`
- Consumer import: `import { Icon } from '@sellgar/kit'` или compound API ближайшего public-компонента.
- Exported/source names: `IconComponent`, `Icon`.
- Props из `IProps`: `className`, `icon`.
- Локальных parts нет.

## Контракт изменения

- Не менять локальные exports (`export { Icon } from './icon.tsx';`, `export { iconName, type TIconName } from './icon.types.ts';`) без оценки public API.
- Так как узел достижим через barrel chain `@sellgar/kit`, изменение имени компонента, props или exported types может быть breaking change.
- Props contract: `className`, `icon`. Новые/изменённые props нужно отражать в story и документации.
- Static/compound members являются частью API; их имена и типы нельзя менять незаметно.

## Фактическое поведение

- Использует memoized derivation/callbacks; зависимости hooks должны оставаться точными.
- Имеет compound/static API через `Object.assign`; static members являются частью consumer contract.
- Имеет callback props; порядок вызовов и disabled guards являются частью поведения.

## Зависимости

- Внешние runtime imports: `react`, `classnames`.
- Локальные imports: `./icon.types.ts`, `./icon-registry.ts`, динамический `src/icons/lazy`.

## Правила изменений

- Сохранять ближайший `index.ts` как интерфейс каталога; не добавлять обходные imports внутрь implementation files.
- Primitive не должен владеть overlay, routing, global feature state или сложным interaction lifecycle.
- Новые helpers/subcomponents держать рядом с компонентом, пока они не используются несколькими соседними узлами.
- Не добавлять зависимость на `features` из core-компонентов.
- Не добавлять новые public exports, theme tokens или i18n API без отдельного решения.

## Риски и точки внимания

- Главный риск — незаметно изменить props, DOM structure или визуальный contract через основной import `@sellgar/kit`.
- Ручная группа чанков у consumer, забирающая весь `@sellgar/kit`, затягивает все ленивые иконки в стартовый чанк (+2 МБ).
- Имена `iconName` должны совпадать с ключами карты загрузчиков.

## Технический долг

- Явный технический долг по текущему source на этом уровне не зафиксирован; при новых находках дополнять этот раздел конкретными фактами.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false`.
- Для изменений public exports, props contract или сборки: `yarn build` в `library/kit`.
- Storybook scenario не найден автоматически; перед поведенческой правкой найти parent scenario или добавить релевантный scenario.
- Для визуальных изменений проверить размеры, disabled/active states, DOM order, keyboard/focus behavior и responsive layout, если они применимы к компоненту.
