# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/controls/calendar-2/month`.

## Что это

`Month` — заголовок и сетка одного месяца `Calendar2`.

## Назначение

Рисует дни месяца (дни соседних месяцев не показываются) и состояния: сегодня, выбрано, начало/конец/середина диапазона, недоступно.

## Граница ответственности

- Отвечает только за разметку месяца; состояние приходит пропсами.

## Как реализован

- Ячейки — `button` с `data-day` (номер календарного дня), roving focus через `tabIndex`.
- `role=grid/row/gridcell`, `aria-selected`, `aria-current=date`.

## Public API и локальные файлы

- Внутренний узел: `Month`. Props: `monthIndex`, `today`, `rangeFrom`, `rangeTo`, `focusedDay`, `isDayDisabled`, `onDayClick`.

## Контракт изменения

- `data-day` используется `Calendar2` для делегирования событий и фокуса — не менять без правки родителя.

## Фактическое поведение

- Если `rangeTo` нет, выделяется один день `rangeFrom`.

## Зависимости

- `systems/date-time`, `content/typography`, `classnames`.

## Правила изменений

- Высоты брать только из `--calendar-2-row-height` и `--calendar-2-title-height`.

## Риски и точки внимания

- Названия месяцев захардкожены на русском.

## Технический долг

- Явный технический долг не зафиксирован.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false` (в `library/kit`; ошибки в `__test__` и `scrollbar/thumb-motion.ts` существовали до узла).
- Для изменений public exports или сборки: `../../node_modules/.bin/vite build` в `library/kit`.
