# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/controls/calendar-2`.

## Что это

`Calendar2` — календарь с бесконечной (виртуализированной) прокруткой месяцев, выбором даты, диапазона и времени.

## Назначение

Новая версия календаря по макету: месяцы идут вертикальной лентой, поля ввода сверху, время выбирается барабанами. Старый `Calendar` пока остаётся без изменений.

## Граница ответственности

- Обязан: держать черновик выбора, синхронизировать его с `value`, вызывать `onChange` из обработчиков событий (не из effect).
- Не делает: всплывающее окно и поле-триггер (это `DatePicker2`).

## Как реализован

- `calendar-2.tsx` — состояние: черновик `{ from, to, time, edge }` в календарных днях, фокусный день (roving focus), день под курсором для предпросмотра диапазона.
- `calendar-2.selection.ts` — чистые функции выбора диапазона и разбора `value`.
- `calendar-2.bounds.ts` — `getCalendarBounds`: первый и последний месяц ленты и крайние доступные дни из `minDate`/`maxDate`/`minMonth`/`maxMonth`. Её же использует `DatePicker2` для проверки ввода.
- Дочерние узлы: `month-list` (виртуализация), `month` (сетка месяца), `date-field` (поля «Начало/Конец/Дата»), `time-wheel` (барабаны), `footer` (Отмена/Применить).
- Высоты строк задаются CSS-переменными `--calendar-2-row-height` и `--calendar-2-title-height` на `.wrapper` и измеряются `month-list` в рантайме.

## Public API и локальные файлы

- `export { Calendar2 }`, `DEFAULT_CALENDAR_2_FORMAT`, типы `TCalendar2Props`, `ICalendar2SingleProps`, `ICalendar2RangeProps`, `IDateRange`.
- Consumer import: `import { Calendar2 } from '@sellgar/kit'`.
- Props как у старого `Calendar`: `autoFocus`, `defaultValue`, `value`, `format`, `timeSelection`, `isDateDisabled`, `onChange`, `onCancel`, `displayTimeZone`; новые: `mode: 'single' | 'range'`, `minDate`, `maxDate`, `minMonth`, `maxMonth`, `showFields` (по умолчанию `false`), `secondsSelection` (по умолчанию `false`), для диапазона `activeEdge` и `onActiveEdgeChange`.
- Тип края: `TCalendar2RangeEdge`.

## Контракт изменения

- `mode='single'`: `value?: string`, `onChange(value: string | undefined)`. Без `timeSelection` выбор дня сразу вызывает `onChange` с началом дня; с `timeSelection` — только по «Применить».
- `mode='range'`: `value?: { from?: string; to?: string }`, `onChange` вызывается после каждого клика: сначала только с `from`, затем с полным диапазоном; `from` — начало дня, `to` — конец дня (23:59:59.999) в `displayTimeZone`. `DatePicker2` пропускает наружу только полный диапазон.
- Формат по умолчанию `YYYY-MM-DDTHH:mm:ss.SSSZ`.

## Фактическое поведение

- Первый клик по диапазону задаёт начало, второй — конец; клик раньше начала начинает диапазон заново; при готовом диапазоне клик начинает новый.
- Фокус в поле «Начало»/«Конец» выбирает, какой край задаст следующий клик.
- Встроенные поля по умолчанию скрыты, `showFields` их включает. С `timeSelection` поле одно — «Дата и время» (`дд.мм.гггг чч:мм`, с `secondsSelection` — `чч:мм:сс`); ввод меняет день и барабаны, `onChange` — по «Применить».
- `secondsSelection` добавляет третий барабан и секунды в поле; без него секунды в значении всегда `0`.
- Календарь вставляется и без пикера: без встроенных полей свои поля потребитель связывает через `value`/`onChange` и `activeEdge`/`onActiveEdgeChange` (если `activeEdge` не передан, край хранится внутри). Пример — story `CustomFields`.
- Фокус дня — внутреннее кольцо (`inset`), иначе соседние ячейки без зазоров и край ленты его обрезают.
- Клавиатура: стрелки, `Home`/`End` (неделя), `PageUp`/`PageDown` (месяц), с `Shift` — год; на недоступные дни фокус не переходит.
- Лента рендерится от `minMonth` до `maxMonth` (любая дата внутри месяца); без них — ±100 лет от сегодняшнего дня. `minDate`/`maxDate` ленту не ограничивают (решение пользователя 15.12.2026: по умолчанию календарь рисует всё, ограничивают только эти два пропа). Дни вне ленты недоступны (клик, клавиатура, поля). `minMonth`/`maxMonth` только ограничивают ленту и не заменяют `minDate`/`maxDate`: чтобы запретить дни внутри крайнего месяца, нужен `minDate`/`maxDate` или `isDateDisabled`. Пример — story `MonthLimits`.
- `isDateDisabled` получает начало дня в `displayTimeZone`, а не локальную полночь: сравнивать дни нужно в том же поясе (`Intl`/`formatDate` с `timeZone`), а не через `getDate()`.
- При внешней смене `value` лента прокручивается к изменившемуся краю (сначала начало, иначе конец); выбранный край при этом сохраняется.

## Зависимости

- Внутренние: `systems/date-time`, `content/typography`, `controls/field`, `controls/input-mask`, `status/label`, `action/button`.

## Правила изменений

- Новые подписи и тексты — осознанное API-решение (i18n слоя нет).
- Не возвращать `moment`.

## Риски и точки внимания

- Виртуализация рассчитывает высоты по CSS-переменным; если стилями поменять высоту строки месяца, не меняя переменную, прокрутка разъедется.
- Ячейка с roving focus может оказаться вне отрисованного окна; тогда Tab в сетку не попадает, пока фокус не вернётся.

## Технический долг

- Подписи («Начало», «Конец», «Время», месяцы, дни недели) на русском без i18n.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false` (в `library/kit`; ошибки в `__test__` и `scrollbar/thumb-motion.ts` существовали до узла).
- Для изменений public exports или сборки: `../../node_modules/.bin/vite build` в `library/kit`.
- Storybook: `clients/storybook/src/kit/controls/calendar-2/calendar-2.stories.tsx`.
