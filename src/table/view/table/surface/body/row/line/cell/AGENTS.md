# Table Cell

- Cell получает элементы коллекции row/column, отображает renderer и измеряет содержимое.
- ExpandTrigger и TreeTrigger передаются в существующий render scope; внешний владелец не импортирует приватный компонент.
- Минимальную высоту и кеш измерений контролирует runtime.
- В обычном режиме observeCell измеряет высоту; ширина контента регистрируется только при
  column.measureContent=true. Явный minWidth (от 40) задаёт нижнюю границу и не отключает измерение.
- В Subrows наружная Cell остаётся единственной ARIA-ячейкой колонки. Дочерний
  Subrows отображает entries на общих CSS subgrid tracks; Entry измеряет только
  естественный content. Высоту всей Line отдельно измеряет browser-адаптер.
- Переключение Subrows/обычного режима освобождает прежний observer. Вложенный
  renderer получает item и исходный root scope; CellContext остаётся root.
- В Subrows граница между корневыми строками использует border-base-neutral;
  разделители дочерних записей остаются border-base-divider. Толщина границы
  не меняется, дополнительные рамки внутри renderer не создаются.

- Горизонтальные pin удерживаются нативным sticky по готовому pinInset; не
  компенсировать scroll через React transform. Непрозрачный фон и локальный z-index
  закрывают центр. В портальном Header pin получают постоянные displayOffset;
  scroll-transform применяется только к центральным ячейкам. Все размеры — numbers.

- Разделитель pin повторяет legacy Table: --numbers-3 только справа у последнего
  левого pin и слева у первого правого pin. Между pin одной группы полос нет.
  Разделитель numbers3 центрируется на геометрической границе через ::after;
  контент обрезается отдельно, ширина колонки не меняется.

- Grid placement и pin coordinates применяет browser TablePresentation; React inline geometry здесь не задавать.

- Измерительная и обычная роли используют один keyed Cell и постоянный Provider.
  Роль скрыта через общий приватный CSS Module `styles/measurement.module.css`, aria-hidden и inert. При смене роли
  browser снимает собственные прежние inline coordinates; !important не используется.
  measurementPass повторно регистрирует переиспользованный источник для новой выборки.

- Внутренний компенсатор не измеряет контент и не имеет controls. При положительной
  ширине сохраняет фон/разделители ячейки без контентных отступов; при нулевой не монтируется.

- Cell выбирает TreeTrigger только для ветвей (treeExpanded задан). Для листа scope получает React.Fragment как стабильный пустой control-slot: renderer не добавляет ложную кнопку или Tab stop. Сам TreeTrigger не скрывает себя; обычная и измерительная Cell используют один выбор по модели строки.
