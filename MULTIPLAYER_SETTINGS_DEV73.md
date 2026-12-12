# Настройки мультиплеера и независимые клиенты Studio — dev.73

Файл → Мультиплеер. Реальный раздел проекта (v3 extension multiplayer73, совместим с прежними проектами, в которых сетевые команды по умолчанию разрешены). Настройки проверяются в renderer и native project codec при загрузке/сохранении. Сохраняются в экспортируемой игре.

* Разрешить сетевые команды, режимы Dedicated Server / Host & Play / LAN.
* maxPlayers 2–32 — предел локально создаваемой комнаты/сервера, нельзя превысить кодом.
* tickHz 10–60, snapshotHz 5..tickHz, resumeMs 1000–120000: применяются к новому локальному серверу, если настройки явно сохранены в проекте. Старые проекты без настройки сохраняют свой server config. Внешний Dedicated Server управляет симуляцией сам.
* connectTimeoutMs 1000–20000 — тайм-аут hello и async room join. discoveryTimeoutMs 200–3000 — default LAN search. discovery false запрещает listener и scan даже если код просит обнаружение.
* diagnostics — журнал типа сетевых событий и transport status без токенов, паролей и пользовательского содержимого.
* сеть_настройки() — проверенная копия текущих настроек, read-only API. При выключенном multiplayer новая сетевая сессия отклоняется до native prompt/порта.

В desktop Studio «Тестовый клиент +» открывает до 4 независимых окон из текущего проекта без повторного ручного открытия/установки. Каждое содержит реальный экспортированный HTML, отдельный in-memory partition и room service, свой game state. Мультиплеер может работать между основным окном и тестовыми клиентами либо между тестовыми окнами. Открытие панели не останавливает игру; сохранение изменённой конфигурации останавливает прежнюю сессию. «Закрыть тестовые клиенты» останавливает созданные ими службы и закрывает окна. Встроенный IPC маршрутизуется по webContents и точному main-frame файлу, lease нельзя использовать в другом окне; sandbox, webSecurity, contextIsolation сохраняются, Node globals отсутствуют.

tests/beta2-multiplayer-settings-unit.cjs: closed schema/limits/v3 codec validation. tests/beta2-multiplayer-settings-ui.cjs: настоящий Electron UI, v3 сохранение, запуск двух независимых окон, isolated localStorage, cross-window IPC refusal, реальный LAN host/guest, сервер 25 Hz/snapshot 10 Hz, resume 3500, close frees port, disabled mode rejects before dialog. Internet signaling/relay config и миграция будут добавлены только вместе с работающими системами.

Дополнительно dev.73 устраняет фактические regressions: WAV download после async offline render оставляет настоящую ссылку готового файла (при сохранённой активации клик автоматически), браузерный тест сохраняет и проверяет PCM. При ошибке WebGL shader/init свежий canvas реально переключается в CPU 3D (не выдаётся за GPU), error reason выводится в startup/console и Android logcat, GLSL varying precision согласована. Forced shader fault, CPU game input/pixels и обычный CPU/WebGL UV/frustum прошли локально. Android APK emulator dev.71/72 действительно загрузился, но 3D-инициализация не прошла; повторная проверка dev.73 необходима.
