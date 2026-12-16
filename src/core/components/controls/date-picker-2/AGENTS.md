# AGENTS.md

## Тип документа

Компонентный AGENTS.

Путь: `src/core/components/controls/date-picker-2`.

## Что это

`DatePicker2` — поле ввода даты или диапазона с маской и `Calendar2` во всплывающем окне.

## Назначение

Замена `Datepicker` с поддержкой диапазонов: дату можно напечатать в поле или выбрать в календаре.

## Граница ответственности

- Обязан: показывать значение в поле, разбирать ввод, открывать и закрывать календарь, после выбора возвращать фокус в поле.
- Не делает: пресеты («Сегодня», «Последние 7 дней» и т.п.) — по решению пользователя их нет.

## Как реализован

- Поле — `InputMask` с маской `__.__.____`, `__.__.____ __:__[:__]` или `__.__.____ – __.__.____`, `showMask` и `separate`: удалённая цифра становится `_`, остальные не сдвигаются. `InputMask` неуправляемый, текст синхронизируется через `ref`.
- `date-picker-2.value.ts` — маски, текст из `value`, разбор текста, проверка `minDate`/`maxDate`/`minMonth`/`maxMonth`/`isDateDisabled` (границы — `getCalendarBounds` из `calendar-2`).
- Всплывающее окно — `@floating-ui/react` напрямую (не `Popover`: его `Trigger` перехватывает пробел и Enter и переключает окно по клику, что ломает ввод). `FloatingFocusManager` не используется: в немодальном режиме он перехватывает Tab из поля.
- Открытие: клик по полю (фокус остаётся в поле) или `ArrowDown` (фокус уходит на выбранный день через `autoFocus` календаря). Фокус через Tab календарь не открывает.
- Закрытие: выбор (фокус возвращается в поле), Escape (тоже в поле), клик снаружи, уход фокуса за пределы поля и календаря (Tab из поля идёт к следующему элементу страницы).
- `onFocus`/`onBlur` вызываются при открытии/закрытии календаря, а не при фокусе поля.
- Без `timeSelection` окно по ширине поля (320–400px); с ним шире: справа барабаны.

## Public API и локальные файлы

- `export { DatePicker2 }`, типы `TDatePicker2Props`, `IDatePicker2SingleProps`, `IDatePicker2RangeProps`.
- Props: `tailIcon`, `badge`, `size`, `target`, `value`, `tabIndex`, `placeholder`, `disabled`, `isClearable`, `format`, `displayTimeZone`, `timeSelection`, `isDateDisabled`, `onChange`, `onFocus`, `onBlur`; новые: `mode`, `minDate`, `maxDate`, `minMonth`, `maxMonth` (лента месяцев календаря, см. `calendar-2`), `showFields`, `secondsSelection`.
- Убраны относительно старого `Datepicker`: `displayFormat` и `templateValue` — поле показывает текст маски.

## Контракт изменения

- `mode='single'`: `value?: string`, `onChange(value?: string)`.
- `mode='range'`: `value?: { from?, to? }`, `onChange(value?: IDateRange)`; из календаря — только полный диапазон.
- Полностью введённое корректное значение сразу уходит в `onChange`; в диапазоне края упорядочиваются (`from` — начало дня, `to` — конец дня).
- Очистка (крестик или пустое поле при потере фокуса) вызывает `onChange(undefined)`.
- `timeSelection` по умолчанию `false` (у старого `Datepicker` было `true`); `secondsSelection` и `showFields` по умолчанию `false`.

## Фактическое поведение

- Некорректная или недоступная дата подсвечивает поле `destructive`; при потере фокуса текст возвращается к текущему значению, пустая маска очищает значение.
- Плейсхолдер по умолчанию — шаблон маски.

## Зависимости

- `calendar-2`, `controls/input-mask`, `systems/floating/drop-down-wrapper`, `systems/date-time`, `@floating-ui/react`, иконки `CalendarLineIcon`, `CloseCircleFillIcon`.

## Правила изменений

- Маски и разбор текста менять в `date-picker-2.value.ts` вместе.

## Риски и точки внимания

- Клик по дню в Safari не переводит фокус на кнопку; чтобы поле не закрыло окно на `blur`, нажатие внутри окна отмечается в `pointerInsideRef`.
- Автоматизация браузера печатает в поле с маской только первый символ, а каретка, поставленная через `setSelectionRange`, сбивает отслеживание выделения в `@react-input/mask` (ввод откатывается). Проверять клавишами (`End`, стрелки) или нативным `input`-event.

## Технический долг

- Подписи и плейсхолдеры на русском без i18n.

## Проверка

- Минимальная проверка source: `../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false` (в `library/kit`; ошибки в `__test__`, `scrollbar/thumb-motion.ts` и `ScrollTimeline` в `src/table` не относятся к узлу).
- Для изменений public exports или сборки: `../../node_modules/.bin/vite build` в `library/kit`.
- Storybook: `clients/storybook/src/kit/controls/date-picker-2/date-picker-2.stories.tsx`.
