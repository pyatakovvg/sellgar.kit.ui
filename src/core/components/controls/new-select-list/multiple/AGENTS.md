# Плоский множественный выбор NewSelectList.Multiple

- Controlled список в форме: options, resolveKey (уникальный string|number), resolveValue, value и onChange. Без иерархии, Floating и tree runtime.
- resolveCaption выводит вторую строку; isOptionDisabled блокирует запись. Native Checkbox обеспечивает label, Space и Tab; отдельная имитация listbox/tree семантики не нужна.
- Локального selection state и сетевых эффектов нет. Нажатие строки вне Checkbox.label и onChange самого Checkbox — раздельные пути одного переключения без двойного события.
- Выбрать все действует только на доступные options, сохраняя значения за пределами options и отключённые выбранные записи. Пустой/disabled список не меняет value.
- Строки — готовый ExtendedOption и Checkbox; скролл — готовый Scrollbar. Собственные стили только для контейнера; потребитель ограничивает высоту через родителя.
- Старый NewSelectList.Multiple.Tree сохраняет API и реализацию. Структурные contracts вариантов независимы.
- Проверки: tsc, scoped formatting/lint, production build и непосредственный потребитель Admin. Stories/component tests в scope не входят.
