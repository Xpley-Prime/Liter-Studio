# Подробный план продолжения

Не начинать всё заново и не дублировать уже работающие системы. Проверять нужные изменения по текущему коду; новые тесты должны проверять поведение, а не только наличие команд. Контрольные dev — сохранение результата, не основание объявлять всю задачу законченной.

## 0. Вход в срез
Восстановить commit из SNAPSHOT, установить зависимости, прочитать отчёты. Повторять существующие тесты при изменении окружения или кода, не называть повторную проверку новой реализацией. Проверить GitHub run последнего SHA, не ориентироваться на старые dev.4 ссылки. Не коммитить node_modules, credentials, локальные пользовательские каталоги.

## 1. Закрепить новые GUI/языковые изменения
1. Добавить тесты UI-полей оформления/масок/nine-slice, негативные входы, save/reopen/export и source conflict. Завершить параметры native controls в инспекторе.
2. Инвентарь: обмен несовместимых стаков, merge overflow 64, cancel/blur/release вне окна, touch, быстрые события и их overflow, conservation по всем операциям. Добавить экспортированный игровой сценарий, а не только Studio run.
3. Завершить реальные raycast нормали/точки/все пересечения и использовать их для блоков в примере. Связать GUI с gameplay, проверить меню↔pointer lock. Только после этого принимать полный сценарий A.
4. GUI-компоненты: popup/context menu/tooltip/radio/tabs, focus/keyboard, пользовательские шрифты. Общая модель и визуальный редактор. Раздельные retro эффекты, alpha masks, сохранение аспектов во всех layouts.
5. Viewport: визуальная сцена и ресурсы, render target на GUI/объекты, camera layer selection, рекурсия зеркал/порталов, disposal и memory tests. Не подменять картинкой.
6. Язык: проверить async constructors/static aliases/array gaps и cancellation/error lifecycle, debugger совместимость. Добавить русские встроенные примеры и единые метаданные операторов/команд. Ограничения не скрывать.

## 2. Завершить язык, IntelliSense, debugger
1. Настоящие модули и namespaces: разрешение относительных путей, import/export функций/классов, cycle policy, один экземпляр модуля, trace file/line. Сохранить старый подключи.
2. Анонимные функции, условные выражения, перегрузки, словари; events subscribe/unsubscribe/queues с совместимым default. Проверять lexical scopes, рекурсию и лимиты.
3. Анализ до запуска: символы/типы/возвраты, источники диагностики без исполнения пользовательского кода.
4. Completion/signatures/current argument/member resolution/assets/addons, Ctrl+Space, навигация, references/rename, snippets/folds/format/search. Единый registry с API docs; локально без ИИ.
5. Отладчик внутри функций/методов, conditional breakpoints, step into/over/out, стек, watch, активные задачи/таймеры, per-function profiling и safe stop.
Приёмка: старые скрипты + новые полноценные игры, тесты ошибок и exported HTML, не только parser AST.

## 3. Физика и игровые системы
Сохранить legacy mode. Проектировать fixed timestep/accumulator, dynamic/static/kinematic, angular velocity/inertia/torque/impulses, collision shapes и широкую фазу; потом friction/restitution mass, sleep, CCD, joints/springs/hinges/limits, triggers/layers/masks. Проверять FPS independence, conservation/penetration/settling, sphere rolling, football/tower/platform/vehicle/pendulum/projectile.

Полный TRS hierarchy/reparent keep-world, local axes/groups/bone attachments/components. FPS/TPS controller: размеры/присед/бег/прыжок/ускорение/ступени/склоны/лазание/плавание/gravity. Настройки устройств/remap/аналоговые оси. NPC perception/hearing/FSM/navigation dynamic obstacles и failure events.

## 4. Рендер, анимация, звук и редакторы
Сначала воспроизвести remaining sorting/transparency/CPU-WebGL различия. Затем opt-in эффекты/UV/face materials/decals/shadows. Animator: blending/state machine/layers/masks/weights/IK/events/root motion с игровыми тестами.

Редакторы: реальные операции model/UV/weights/Undo, texture layers/selection/seamless/animation/512, particle emitter/curves/live preview/resource. Audio waveform/trim/fade/non-destructive montage и mixer/runtime priorities/zones/layers/disposal. Timeline tracks/Bezier/events/nesting/scrub; level gizmo/groups/prefabs/scenes/terrain/persistent inspector. Все ресурсы синхронизировать с проектом и экспортом.

## 5. Производительность
Профилировщик с реальными counters/timings/1% low; разделять CPU и GPU. Baseline сценарии F, затем spatial indexing/culling/batching/instancing/static merge/pooling/LOD/streaming/update distances/lights/particles/interpreter. Поднимать ресурсы лишь после измеренного эффекта. Матрица 100→10 000, стабильность/память/слабый ПК/mobile/powerful. 20k triangles и 512 textures сохраняются.

## 6. P2 и Windows/экспорт
Project v3 resources/IDs/migrations/atomic+backup+crash recovery/dirty protection. Addon manifest/version/dependencies/capabilities/isolated JS and Liter tools/extensions, limits/install/export/development mode без отключения Electron security. Server runtime + два клиента/reconnect/validation/rate limits/interpolation/chat. Windows icons/associations/single instance/open/uninstall с user choice. Export EXE/APK реальные сборки, HTML/PWA/offline/assets/dependencies; Yandex SDK проверить по актуальной официальной документации при реализации.

## 7. Финальная приёмка
Все 78 критериев Beta1 и все пункты 1–41 Beta2 имеют source/test/evidence. Запустить A–F, старые игры, сохранение/повторное открытие, платформы/устройства/разрешения/раскладки. Недоступные материалы запросить по конкретному пробелу, не придумывать результат. Опубликовать две сборки, проверить ссылки и конкретный SHA. Только после выполнения критериев собрать финальный справочник из реализованного API. До этого сохранять промежуточные отчёты и честный remaining list.
