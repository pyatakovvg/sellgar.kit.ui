# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/controls/date-time-picker-2`.

## Что это

`DateTimePicker2` — `DatePicker2` в режиме одной даты с выбором времени.

## Назначение

Отдельное имя для сценария «дата и время».

## Граница ответственности

- Только фиксирует `mode='single'` и `timeSelection`.

## Как реализован

- Обёртка над `DatePicker2`; поле ввода `дд.мм.гггг чч:мм`, с `secondsSelection` — `чч:мм:сс`.

## Public API и локальные файлы

- `export { DateTimePicker2 }`, тип `TDateTimePicker2Props` (props `DatePicker2` без `mode` и `timeSelection`).

## Контракт изменения

- Изменения props наследуются от `DatePicker2`.

## Фактическое поведение

- Из календаря значение применяется кнопкой «Применить»; полностью введённое в поле — сразу.

## Зависимости

- `date-picker-2`.

## Правила изменений

- Логику держать в `DatePicker2`/`Calendar2`.

## Риски и точки внимания

- Нет.

## Технический долг

- Явный технический долг не зафиксирован.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false` (в `library/kit`; ошибки в `__test__` и `scrollbar/thumb-motion.ts` существовали до узла).
- Для изменений public exports или сборки: `../../node_modules/.bin/vite build` в `library/kit`.
- Storybook: `clients/storybook/src/kit/controls/date-picker-2/date-picker-2.stories.tsx` (story `DateTime`).
