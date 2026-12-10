# TreeTrigger

- Внутренняя кнопка раскрытия ветви, доступная через `Cell.render` scope.
- Состояние получает из RowContext, команду передаёт browser/runtime; дерево не хранит в React.
- Клик кнопки исключается стандартным guard из primary row action.

- Видимость принадлежит Cell: renderer получает этот control только для ветвей; для листа Cell предоставляет пустой React.Fragment-slot. TreeTrigger всегда отображает настоящую кнопку и не проверяет отдельно hasChildren.
