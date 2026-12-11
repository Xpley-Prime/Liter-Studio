# Дополнение Host & Play: фактический статус

Полный текст владельца: MULTIPLAYER_BETA2_ADDENDUM.md. Новая область приёмки отдельно от 78 требований исходного Beta1. Ничего из нижеперечисленного не считается выполненным по одной архитектуре.

| Раздел | Фактический статус dev.71 |
|---|---|
| 1–2 Dedicated | Существующий Node runtime и клиент dev.57 сохранены, локальный сервер открывается в desktop Studio только на loopback. RoomHost в Studio и Windows native kit проверен, реальный portable EXE собран и игровой двухклиентский сценарий исполнен на одном ПК; отдельная полная проверка quit/CI ещё идёт. LAN discovery открыт. |
| 3 Internet | Direct WS к выделенному серверу по адресу; тест через разные сети, публичные/приватные комнаты с кодом, NAT traversal/relay и самостоятельная сигнализация не выполнены. |
| 4 Liter API | Существующий network API (MULTIPLAYER_DEV.md), Dev.71: 10 room commands, native consent, real async result, direct invite URL/code+address, role, password/access/kick/close. Code-only/discovery/relay открыты. |
| 5 Events | Presence, disconnect, reconnect, ошибки и события network имеются; Room lifecycle, create/join error, kicked, presence и host loss добавлены, migration открыта. |
| 6 Migration | Не начато, нельзя переносить произвольные trusted server hooks без контракта снимков. |
| 7 Sync/server logic | Авторитетное движение, snapshot и свойства фиксированных entities, reconnect и typed validation работают dev.57; dynamic spawn/despawn, Liter server script, перенос состояния требуют реализации. |
| 8 Settings/testing | Старый сервер вручную настраивается, редактор запускает localhost через публичный API; отдельная панель и несколько клиентов открыты. |
| 9 Platforms | Browser/Electron WS клиент; Studio+native kit runtime и реальный portable EXE на одном ПК; Android host/WebRTC/mобильные устройства открыты. |
| 10 Security | Старый transport caps и validation, Роль хоста, отдельный токен, room password, bounded requests, native consent, lease/source IPC, close/port release проверены. Discovery/relay threat tests открыты. Sandbox Electron не отключать. |
| 11 Games/tests | Есть NETWORK_ARENA и loopback two clients dedicated tests; 15 новых проверок фиксируются отдельно, физическая LAN/разные сети только по факту. |
| 12 Docs | Новая документация только по реализованным командам и фактическим тестам каждой dev. |
| 13 Priority | Windows Host & Play → LAN → room UX/API → internet infrastructure → dynamic authority/Liter logic → migration → cross-platform. Rust/WGPU не входит. |

Первый этап: общий управляемый сервер внутри native wrapper (никакой установки Node у игрока), явная сетевая роль/room consent, автоматический порт и подключение самого хоста, корректное освобождение и отдельный реальный EXE acceptance. Затем UDP discovery на локальной сети без внешнего сервиса, код/пароли, список; релейная инфраструктура и NAT traversal разрабатываются отдельным этапом.

## Dev.71 verification

HOST_PLAY_DEV.md, EXAMPLES/HOST_AND_PLAY_ARENA.terproj, tests/beta2-room-host.cjs, tests/beta2-room-game.cjs, tests/beta2-native-room-game.cjs. Actual unit/integration 3 room tests, host+browser/Windows kit, dedicated regression. Сборка actual Windows EXE 94 889 886 bytes; двухклиентский игровой сценарий пройден на повторной попытке, полный тест repeated room+quit продолжается. Не физический второй компьютер и не Internet. Следующее — UDP LAN discovery и code-only LAN join.
