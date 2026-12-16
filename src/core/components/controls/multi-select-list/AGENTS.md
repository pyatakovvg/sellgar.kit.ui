# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/controls/multi-select-list`.

## Что это

`MultiSelectList` — inline-контрол множественного выбора в срезе `core/components/controls`.

## Назначение

Рендерит список options для множественного выбора без trigger, floating layer, portal и mobile sheet.

## Граница ответственности

- Компонент отвечает только за inline listbox-разметку, multiple selection state и callbacks.
- Контракт options должен оставаться близким к `Select`/`MultiSelect`: `optionKey`, `optionValue`,
  `options`, `value`, `defaultValue`, `templateOption`, `onChange`.
- Не использовать локальные implementation details `Select` или `MultiSelect`.
- Визуальные option items собирать через публичный navigation-компонент `SelectOption`.

## Public API и локальные файлы

- `export { MultiSelectList } from './multi-select-list.tsx';`
- Consumer import: `import { MultiSelectList } from '@sellgar/kit'`.
- Source: `multi-select-list.tsx`.

## Правила изменений

- Не добавлять floating/open/close lifecycle в этот компонент.
- Новые props должны быть отражены в stories.
- Изменение props является изменением public API через `@sellgar/kit`.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false`.
- Storybook scenario: `clients/storybook/src/kit/controls/multi-select-list/multi-select-list.stories.tsx`.
