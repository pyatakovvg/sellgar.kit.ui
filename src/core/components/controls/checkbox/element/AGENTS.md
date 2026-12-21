# Checkbox.Element

Приватная реализация input и индикатора штатного Checkbox. Публичный API и внешний вид сохраняются; новые exports не добавлять.

## Состояние

- Чистый checkboxStateReducer описывает unchecked/checked/mixed. В mixed сохраняется underlying checked: оба сочетания существующих checked/isIndeterminate допустимы.
- Controlled checked берётся непосредственно из props через resolve; его нельзя копировать в локальное состояние и затем синхронизировать эффектами.
- React.useReducer хранит только существующий uncontrolled режим defaultChecked. Native change передаёт фактический checked; native defaultChecked и form.reset сохраняются.
- Фон, видимость и вид иконки определяются одним FSM-состоянием через классы checked/indeterminate. CSS :checked/:indeterminate не участвует в отображении выбора.
- Native indeterminate синхронизируется callback ref во время commit. Effect/useLayoutEffect, key/remount и дополнительные компоненты-замены не нужны.
- Callback ref также согласует uncontrolled checked с нативным input при изменении defaultChecked и подписывается на reset его form. Cleanup удаляет listener. Чтение checked после reset выполняется в microtask после default action; отменённый reset игнорируется.

## Сохранение контракта

- size/isIndeterminate, native attributes, value/name, disabled/readOnly, onBlur и формат native onChange не меняются.
- onChange вызывается один раз с исходным React.ChangeEvent<HTMLInputElement>.
- Существующие IProps и локальный фасад сохраняются; внутренний reducer не экспортируется из фасада.
- Используются прежние CSS tokens, размеры, иконки и focus/hover/disabled оформление. Изменяются только селекторы состояния выбора.
- По отдельному запросу пользователя hover сглажен: border-color/background-color используют measurements-transition (200 ms); prefers-reduced-motion отключает transition. Прочие расхождения с Figma не исправляются этой правкой.

## Проверки

- TypeScript кита, scoped Prettier/ESLint/Stylelint.
- Чистые unit-тесты reducer через node, без component tests и новых stories.
- Browser smoke штатного Checkbox: оба размера, none/mixed/checked, оба underlying checked при mixed, native change, defaultChecked, изменение defaultChecked, обычный/отменённый form.reset, disabled и клавиатура.
- Исходный сценарий NewSelectList.Multiple в форме магазина: выбор способов по одному, общий переключатель и независимый выбор ПВЗ. Ничего не сохранять.
