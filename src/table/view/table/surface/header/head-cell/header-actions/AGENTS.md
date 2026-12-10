# HeaderActions

- Приватный control HeadCell; читает декларации действий через environment и контекст колонки.
- Владеет open state. Использует kit Popover для positioning, portal, focus и dismiss.
- HeadCell монтирует control только при непустом наборе Actions; удаление деклараций сбрасывает open state. Trigger содержит единственную фокусируемую нативную кнопку; его wrapper не входит в Tab order.
- Действия отображаются нативными кнопками внутри group; Tab/Enter и disabled сохраняются.
- Фасад экспортирует только HeaderActions. Декларации и callbacks принадлежат configurator.

- Нативная кнопка задаёт aria-expanded/aria-haspopup и использует свой стандартный click. Enter/Space не всплывают в заменяющий keyboard-handler Popover.Trigger, остальные клавиши сохраняют dismiss. Общий Popover не меняется; его FocusManager возвращает фокус на первый tabbable child reference.
