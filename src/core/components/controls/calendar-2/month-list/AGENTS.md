# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/controls/calendar-2/month-list`.

## Что это

`MonthList` — виртуализированный вертикальный список месяцев для `Calendar2`.

## Назначение

Рендерит только видимые месяцы (плюс один экран сверху и снизу) из диапазона в сотни лет.

## Граница ответственности

- Обязан: считать смещения месяцев, искать видимые месяцы, прокручивать к месяцу/строке.
- Не знает о выборе и днях: месяц рисует `renderMonth`.

## Как реализован

- `use-month-layout.hook.ts`: префиксные суммы высот в `Float64Array`, бинарный поиск месяца по `scrollTop`.
- Высоты строки и заголовка измеряются невидимыми пробами с CSS-переменными; `ResizeObserver` следит за контейнером.
- Обновление `scrollTop` троттлится через `requestAnimationFrame`.

## Public API и локальные файлы

- Внутренний узел: `MonthList`, тип `IMonthListHandle` (`scrollToMonth`, `ensureRowVisible`, `getContainer`) через `ref`.

## Контракт изменения

- Высота месяца = `title + weeks * row`; `Month` обязан соблюдать эти же CSS-переменные.

## Фактическое поведение

- `onVisibleChange` вызывается при смене видимого окна; `Calendar2` использует его, чтобы доставить фокус в ячейку после прокрутки.

## Зависимости

- Только `react` и `systems/date-time`.

## Правила изменений

- Не делать узел публичным без решения.

## Риски и точки внимания

- Требует `ResizeObserver`.

## Технический долг

- Явный технический долг не зафиксирован.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false` (в `library/kit`; ошибки в `__test__` и `scrollbar/thumb-motion.ts` существовали до узла).
- Для изменений public exports или сборки: `../../node_modules/.bin/vite build` в `library/kit`.
