# Table Line

- Line владеет main grid, click/doubleClick/contextMenu и коллекцией Cell.
- Высоту и ширины получает из snapshot и RowContext; математику не дублирует.
- Pending single click отменяется doubleClick/contextMenu и при unmount.
- Последняя Line передаёт browser observer свой DOM-узел строки, без зависимости от ячеек.
- Subrows не создаёт дополнительные логические Row. Line получает ленивый план
  дочерних коллекций, передаёт его Cell через локальный Context и остаётся
  единственной единицей событий, выбора, Expand и lastRowTrigger.
- В Subrows естественные внутренние tracks рассчитывает браузер. Невидимый
  контейнер constraints принадлежит TablePresentation и сохраняет измеренную
  высоту содержимого колонок, ушедших за горизонтальное окно.

- Выбор строки читается отдельной подпиской SelectionRuntime; selected меняет
  только подсветку/ARIA. Клик самой строки не становится командой выбора.
