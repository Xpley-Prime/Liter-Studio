# Дополнение Host & Play: фактический статус

Полный текст владельца: MULTIPLAYER_BETA2_ADDENDUM.md. Новая область приёмки отдельно от 78 требований исходного Beta1. Ничего из нижеперечисленного не считается выполненным по одной архитектуре.

| Раздел | Статус начала разработки после dev.70 |
|---|---|
| 1–2 Dedicated | Существующий Node runtime и клиент dev.57 сохранены, локальный сервер открывается в desktop Studio только на loopback. Host & Play экспорт EXE и LAN discovery ещё не проверены. |
| 3 Internet | Direct WS к выделенному серверу по адресу; тест через разные сети, публичные/приватные комнаты с кодом, NAT traversal/relay и самостоятельная сигнализация не выполнены. |
| 4 Liter API | Существующий network API (MULTIPLAYER_DEV.md), новые room-команды пока не добавлены. |
| 5 Events | Presence, disconnect, reconnect, ошибки и события network имеются; room lifecycle и migration остаются. |
| 6 Migration | Не начато, нельзя переносить произвольные trusted server hooks без контракта снимков. |
| 7 Sync/server logic | Авторитетное движение, snapshot и свойства фиксированных entities, reconnect и typed validation работают dev.57; dynamic spawn/despawn, Liter server script, перенос состояния требуют реализации. |
| 8 Settings/testing | Старый сервер вручную настраивается, редактор запускает localhost через публичный API; отдельная панель и несколько клиентов открыты. |
| 9 Platforms | Browser/Electron WS клиент; проверка встроенного хоста в EXE/Android и browser WebRTC отсутствует. |
| 10 Security | Старый transport caps и validation, роли хоста и LAN/relay consent/изоляция ещё не проверены. Sandbox Electron не отключать. |
| 11 Games/tests | Есть NETWORK_ARENA и loopback two clients dedicated tests; 15 новых проверок фиксируются отдельно, физическая LAN/разные сети только по факту. |
| 12 Docs | Новая документация только по реализованным командам и фактическим тестам каждой dev. |
| 13 Priority | Windows Host & Play → LAN → room UX/API → internet infrastructure → dynamic authority/Liter logic → migration → cross-platform. Rust/WGPU не входит. |

Первый этап: общий управляемый сервер внутри native wrapper (никакой установки Node у игрока), явная сетевая роль/room consent, автоматический порт и подключение самого хоста, корректное освобождение и отдельный реальный EXE acceptance. Затем UDP discovery на локальной сети без внешнего сервиса, код/пароли, список; релейная инфраструктура и NAT traversal разрабатываются отдельным этапом.
