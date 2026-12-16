# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/user/user`.

## Что это

`User` — компонент в срезе `core/components`.

## Назначение

User composition для отображения пользователя, avatar/name и связанных subparts.

## Граница ответственности

- Отвечает за поведение и разметку, которые реализованы в собственном source каталога.
- Не должен брать на себя ответственность соседних слоёв: primitives не владеют lifecycle, compositions не становятся runtime interaction без отдельного решения, interactions не превращаются в feature runtime.
- Дочерние части каталога считаются implementation details, если они не экспортированы через parent public API.
- Дочерние узлы: `name`.

## Как реализован

- Public/local entrypoint: `src/core/components/user/user/index.ts`.
- Source: `src/core/components/user/user/user.tsx`.
- Child node: `src/core/components/user/user/name`.
- Имеет callback props; порядок вызовов и disabled guards являются частью поведения.

## Public API и локальные файлы

- `export { User } from './user.tsx';`
- Consumer import: `import { User } from '@sellgar/kit'` или compound API ближайшего public-компонента.
- Exported/source names: `User`.
- Props из `IProps`: `name`, `caption`, `badge`, `avatarColor`, `avatarTheme`, `hideUser`, `onClick`, `ref`.
- С `onClick` — `role="button"`, `tabIndex=0`, Enter/Space. Фокус с клавиатуры: скруглённый фон `--background-overlay-active-normal` и `@apply --focus-control`. Отступы разделены на `margin` (`0 --numbers-8 --numbers-8`) и `padding` (`--numbers-4 --numbers-8`): высота как у пункта меню сайдбара: подсветка и кольцо совпадают по ширине с пунктами меню и не налезают на границу сайдбара.
- Локальные parts: `name`.

## Контракт изменения

- Не менять локальные exports (`export { User } from './user.tsx';`) без оценки public API.
- Так как узел достижим через barrel chain `@sellgar/kit`, изменение имени компонента, props или exported types может быть breaking change.
- Props contract: `name`, `caption`, `badge`, `avatarColor`, `avatarTheme`, `hideUser`, `onClick`, `ref`. Новые/изменённые props нужно отражать в story и документации.

## Фактическое поведение

- Имеет callback props; порядок вызовов и disabled guards являются частью поведения.

## Зависимости

- Внешние runtime imports: `react`, `classnames`.
- Локальные imports: `./name`, `../../..`, `./default.module.css`.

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
- Storybook scenario: `../../clients/storybook/src/kit/subcomponents/user/user.stories.tsx`.
- Для визуальных изменений проверить размеры, disabled/active states, DOM order, keyboard/focus behavior и responsive layout, если они применимы к компоненту.
