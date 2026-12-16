# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/controls/select-list`.

## Что это

`SelectList` — inline-контрол одиночного выбора в срезе `core/components/controls`.

## Назначение

Рендерит список options для выбора без trigger, floating layer, portal и mobile sheet.

## Граница ответственности

- Компонент отвечает только за inline listbox-разметку, selection state и callbacks.
- Контракт options должен оставаться близким к `Select`: `optionKey`, `optionValue`, `options`,
  `value`, `templateOption`, `onChange`.
- Не использовать локальные implementation details `Select` или `MultiSelect`.
- Визуальные option items собирать через публичный navigation-компонент `SelectOption`.

## Public API и локальные файлы

- `export { SelectList } from './select-list.tsx';`
- Consumer import: `import { SelectList } from '@sellgar/kit'`.
- Source: `select-list.tsx`.

## Правила изменений

- Не добавлять floating/open/close lifecycle в этот компонент.
- Новые props должны быть отражены в stories.
- Изменение props является изменением public API через `@sellgar/kit`.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false`.
- Storybook scenario: `clients/storybook/src/kit/controls/select-list/select-list.stories.tsx`.
