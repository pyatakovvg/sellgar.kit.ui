# Чистые операции выбора дерева

Внутренние функции общего systems/tree-selection; импортируются через index.ts.
findSelectedTreeEntries сопоставляет переданное множество кандидатов с controlled
value через resolveKey/isValueEqual и не определяет допустимость ветвей.
getSelectableTreeLeaves и getTreeSelectionStates сохраняют прежний каскадный
алгоритм доступных листьев; total/selected не являются checkbox-состоянием
independent режима. toggleTreeValues создаёт новый массив, сохраняет чужие значения
и использует isValueEqual для поиска и удаления результатов.
Не хранить здесь React state, DOM или выбор behavior.
