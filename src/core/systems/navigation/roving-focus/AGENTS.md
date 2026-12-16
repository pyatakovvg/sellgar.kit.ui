# AGENTS.md

## Тип документа

System AGENTS.

Путь: `src/core/systems/navigation/roving-focus`.

## Что это

Headless runtime-система «roving tabindex»: клавиатурный фокус внутри группы связанных элементов (список, меню, панель навигации).

## Назначение

- В Tab-порядке группа — одна остановка. Все фокусируемые элементы внутри корня, которые не являются пунктами `Item`, получают `tabindex="-1"`: например, свёрнутая копия `Sidebar.Collapsed`. Кликать по ним можно, по Tab — нет.
- Стрелки (по `orientation`) и `Home`/`End` переводят DOM-фокус между пунктами, с зацикливанием.
- `tabIndex` пунктов система выставляет сама, императивно.
- `hasFocus` группы (фокус с клавиатуры внутри, `:focus-visible`) отдаётся в function-режиме `children` у `RovingFocus` — например, чтобы раскрыть `Sidebar`.
- `hasFocus` пункта (он — текущая Tab-остановка) отдаётся в function-режиме `Item` — только для визуального состояния потребителя.

## Граница ответственности

- Рендерит один свой `div` (корень группы) и больше никакого DOM.
- Не рисует фокус: рамку показывает CSS потребителя (`:focus-visible` на элементе, который получает фокус).
- Не управляет раскрытием контента сам: отдаёт `hasFocus`, а потребитель передаёт его компоненту (`<Sidebar open={hasFocus}>`).
- Вложенная grid-навигация не поддерживается.

## Как реализован

- Public entrypoint: `index.ts`. Source: `roving-focus.tsx`, `context.ts`, `utils.ts`.
- `RovingFocus` рендерит `<div {...props} onFocus onBlur onKeyDown>`; эти обработчики из пропсов не принимаются (`Omit`), остальные атрибуты `div` (`className`, `style`, `aria-*`) прокидываются.
- `children` у `RovingFocus` — узлы либо функция `({ hasFocus }) => ReactNode`. `hasFocus` становится `true` на `focus` с `:focus-visible` (клик мышью не считается) и `false` на `blur`, когда `relatedTarget` вне корневого `div`.
- `RovingFocus.Item` — `children`: один React-элемент (ему клонируется `ref`) либо функция `({ hasFocus, ref }) => ReactNode`.
- Регистрация через контекст (`register`/`unregister`) из ref-callback `Item` со стабильным `id` (`useId`). Список пунктов сортируется по порядку в DOM (`compareDocumentPosition`), поэтому условно появившийся пункт встаёт на своё место.
- Текущий пункт для `onFocus`/`onKeyDown` определяется по DOM: пункт, который содержит `event.target`. Фокус на элементах группы вне `Item` стрелками не обрабатывается.
- `currentId` в state нужен только для `hasFocus`.
- Элементы вне `Item` убираются из Tab в `useLayoutEffect` и при каждой мутации поддерева (`MutationObserver`: `childList`, `subtree`, атрибут `tabindex`). Пункты сравниваются по DOM-узлу; уже стоящий `-1` не переписывается, поэтому наблюдатель не зацикливается.
- Фокус и клавиши из порталов всплывают по React-дереву до корня, поэтому `onFocus` учитывает только `event.target` внутри корневого `div` по DOM.
- `handleKeyDown` сам обновляет `tabIndex`/`currentId` до `.focus()`, не дожидаясь события фокуса.
- `Item` — компонент, а не хук: пункты рендерятся условно (`Guarded`, feature-флаги), хук в родителе ломал бы правила хуков.

## Public API

- `RovingFocus`: `orientation?: 'vertical' | 'horizontal'` (по умолчанию `'vertical'`), `children` — узлы или функция, + атрибуты `div`.
- `RovingFocus.Item`: `children` — элемент или функция.
- Типы: `IRovingFocusProps`, `IRovingFocusItemProps`, `TRovingFocusItemState`, `TRovingFocusOrientation`, `TRovingFocusState`.

## Контракт изменения

- Ребёнок `Item` в element-режиме — один интерактивный элемент, форвардящий `ref` на DOM-узел. Без `ref` пункт не регистрируется и, как любой не-пункт, выпадает из Tab.
- `WidgetHost` `ref` не форвардит, но пропсы виджета доходят до view: виджет объявляет `ref` в своих `TProps` и вешает его на элемент, а потребитель берёт function-режим: `<RovingFocus.Item>{({ ref }) => <WidgetHost token={UserWidget} props={{ ref }} />}</RovingFocus.Item>`.
- Зацикливание стрелок и `Home`/`End` — часть контракта.

## Правила изменений

- Не добавлять per-item обработчики: всё слушается на корневом `div`.
- `setNodeRef` в `Item` зависит от `register`/`unregister`, а не от объекта контекста; объединённый ref мемоизирован. Иначе на каждую смену `currentId` React переподключал бы ref у всех пунктов, а `unregister` сбрасывал бы Tab-остановку на первый пункт.

## Проверка

- `../../../../node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false`
- Storybook: `Kit/Systems/Navigation/RovingFocus`, `Kit/Navigation/Sidebar/Keyboard Navigation`.
- Вручную: Tab в группу, стрелки с зацикливанием, `Home`/`End`, Tab наружу, клик мышью переносит Tab-остановку, Shift+Tab из элемента после группы с первого раза встаёт на последний использованный пункт.
