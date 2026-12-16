# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/navigation/option`.

## Что это

`Option` — компонент в срезе `core/components`.

## Назначение

Reusable option composition для строк выбора, меню и dropdown-like компонентов.

## Граница ответственности

- Отвечает за поведение и разметку, которые реализованы в собственном source каталога.
- Не должен брать на себя ответственность соседних слоёв: primitives не владеют lifecycle, compositions не становятся runtime interaction без отдельного решения, interactions не превращаются в feature runtime.
- Дочерние части каталога считаются implementation details, если они не экспортированы через parent public API.
- `presentation` экспортируется как compound API `Option.Presentation` и является layout-only слоем без interactive state/background/focus ownership.

## Как реализован

- Public/local entrypoint: `src/core/components/navigation/option/index.ts`.
- Source: `src/core/components/navigation/option/option.tsx`.
- Child node: `presentation`.
- Использует memoized derivation/callbacks; зависимости hooks должны оставаться точными.
- Клонирует children; нужно сохранять порядок props override, keys и поведение невалидных children.

## Public API и локальные файлы

- `export { Option } from './option.tsx';`
- Consumer import: `import { Option } from '@sellgar/kit'` или compound API ближайшего public-компонента.
- Exported/source names: `Option`, `IProps`, `Option.Presentation`.
- Props из `IProps`: `leadIcon`, `active`, `label`, `badge`, `toggle`.
- Локальные parts: `presentation`.

## Контракт изменения

- Не менять локальные exports (`export { Option } from './option.tsx';`) без оценки public API.
- Так как узел достижим через barrel chain `@sellgar/kit`, изменение имени компонента, props или exported types может быть breaking change.
- Props contract: `leadIcon`, `active`, `label`, `badge`, `toggle`; для `Option.Presentation` — layout props без interactive states. Новые/изменённые props нужно отражать в story и документации.
- При `cloneElement` явно сохранять порядок приоритета props родителя и ребёнка.

## Фактическое поведение

- Использует memoized derivation/callbacks; зависимости hooks должны оставаться точными.
- Клонирует children; нужно сохранять порядок props override, keys и поведение невалидных children.

## Зависимости

- Внешние runtime imports: `react`, `classnames`.
- Локальные imports: `../../..`, `./default.module.css`.

## Правила изменений

- Сохранять ближайший `index.ts` как интерфейс каталога; не добавлять обходные imports внутрь implementation files.
- Composition может собирать primitives/subcomponents, но не должна становиться владельцем focus/open/selection lifecycle без переноса в `interactions`.
- Новые helpers/subcomponents держать рядом с компонентом, пока они не используются несколькими соседними узлами.
- Не добавлять зависимость на `features` из core-компонентов.
- Не добавлять новые public exports, theme tokens или i18n API без отдельного решения.

## Риски и точки внимания

- Главный риск — незаметно изменить props, DOM structure или визуальный contract через основной import `@sellgar/kit`.

## Технический долг

- Явный технический долг по текущему source на этом уровне не зафиксирован; при новых находках дополнять этот раздел конкретными фактами.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false`.
- Для изменений public exports, props contract или сборки: `yarn build` в `library/kit`.
- Storybook scenario: `../../clients/storybook/src/kit/misc/option/option.stories.tsx`.
- Для визуальных изменений проверить размеры, disabled/active states, DOM order, keyboard/focus behavior и responsive layout, если они применимы к компоненту.
