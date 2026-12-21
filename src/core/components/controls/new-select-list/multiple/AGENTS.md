# Плоский множественный выбор NewSelectList.Multiple

- Controlled список в форме: options, resolveKey (уникальный string|number), resolveValue, value и onChange. Без иерархии, Floating и tree runtime.
- value — единственный источник выбора. Чистый selectionReducer получает актуальный value и действие непосредственно в обработчике; локальной копии value, эффектов onChange и сетевых эффектов нет.
- Reducer обрабатывает toggle одной опции, set доступного набора и toggle-all. Частичный выбор при toggle-all дополняется до полного; повторный toggle-all снимает доступные значения. Значения вне доступного набора сохраняются.
- resolveCaption выводит вторую строку; isOptionDisabled блокирует запись. Disabled всего списка блокирует действия, сохраняя отображение выбора и счётчик доступных опций.
- Строки — готовые ExtendedOption и Checkbox без selected/active заливки. Checkbox обрабатывает native change; обработчик строки работает только вне label, исключая повторное переключение.
- Нативные Checkbox обеспечивают label, Space и Tab. Самописного listbox, roving focus и readOnly input внутри кликабельного option нет.
- «Выбрать все» — штатный controlled Checkbox в header вне Scrollbar. Checked/mixed вычисляются по выбранным доступным опциям. Это управляющий контрол, не опция списка.
- Не создавать собственную копию Checkbox, key/remount, принудительные DOM checked или переопределения CSS общего Checkbox. Если причина дефекта находится в общем компоненте, сначала представить доказательства и согласовать изменение его границы.
- Счётчик доступных записей — штатный Badge sm без переопределения стилей. Разделительная граница header задана его собственным border; импорт Divider не нужен.
- Собственные стили относятся только к контейнерам списка. Общие Checkbox, SelectOption, ExtendedOption, Badge и Divider не менять.
- Пустой/disabled список не вызывает onChange. Старый NewSelectList.Multiple.Tree сохраняет API и реализацию.
- Проверки: tsc, scoped Prettier/ESLint/Stylelint, unit reducer через node и browser smoke непосредственного потребителя Admin. Stories/component tests в scope не входят.
