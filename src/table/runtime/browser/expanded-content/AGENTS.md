# Expanded DOM measurement

- ExpandedContent принадлежит одному слоту Expanded. Знает только DOM и CSS: не импортирует runtime, browser таблицы, React, конфигуратор или тип содержимого.
- Никаких register/source/subscribe протоколов для дочерних компонентов. Произвольное содержимое измеряется одинаково через native min-content sizing.
- CSS size containment — нативная граница intrinsic layout: дочерние узлы такого элемента не клонируются и не наблюдаются. Используется его собственный CSS intrinsic size, без распознавания таблиц или библиотек.
- Измерения кешируются; чистая прокрутка и изменения внутри containment boundary не запускают повторное измерение. DOM, размеры, загрузка изображений и шрифтов инвалидируют кеш.
- Проба скрыта, inert, не участвует в layout/прокрутке, не дублирует IDs/name/autofocus. Observers/listeners/probe освобождаются при unmount.

- Общий measurement-content создаёт инертный снимок DOM в отдельном Document: custom elements, media и shadow hosts не запускают lifecycle повторно; обычные поля сохраняют текущее состояние.
