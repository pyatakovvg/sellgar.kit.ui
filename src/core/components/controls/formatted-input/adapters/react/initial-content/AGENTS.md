# InitialContent

Внутренняя начальная разметка `FormattedInput` для SSR и первого клиентского рендера.

- Получает `value`, `placeholder`, plugins и те же CSS classes, что browser renderer.
- Строит состояние и отображение через общий `FormattedInputPluginProjection`.
- Не запускает команды, callbacks, DOM events или синхронизацию выделения.
- Рендерит строки, символы и их оформление; не реализует formatter algorithms.
- После запуска browser editor родитель удаляет этот компонент через React.
- Не экспортируется из публичного фасада `FormattedInput`.

Проверка: TypeScript пакета; SSR/гидратация, отсутствие дублирования,
повторный mount/cleanup в StrictMode и начальное оформление в браузере.
