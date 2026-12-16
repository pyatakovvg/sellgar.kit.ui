# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/controls/calendar-2/footer`.

## Что это

`Footer` — кнопки «Отмена» и «Применить» для режима с выбором времени.

## Назначение

Подтверждение даты и времени в `Calendar2`.

## Граница ответственности

- Только разметка кнопок.

## Как реализован

- Две кнопки `Button` (`secondary`, `primary`, `size='sm'`).

## Public API и локальные файлы

- Внутренний узел: `Footer`. Props: `isApplyDisabled`, `onApply`, `onCancel`.

## Контракт изменения

- Без изменений контракта кнопок.

## Фактическое поведение

- «Применить» недоступна, пока не выбрана дата.

## Зависимости

- `action/button`.

## Правила изменений

- Не делать узел публичным без решения.

## Риски и точки внимания

- Тексты на русском.

## Технический долг

- Явный технический долг не зафиксирован.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false` (в `library/kit`; ошибки в `__test__` и `scrollbar/thumb-motion.ts` существовали до узла).
- Для изменений public exports или сборки: `../../node_modules/.bin/vite build` в `library/kit`.
