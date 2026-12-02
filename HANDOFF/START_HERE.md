# Продолжение Liter Studio Beta 2

Это резервный пакет разработки, НЕ финальный справочник и НЕ завершённая Beta 2. Пользователь просит продолжать до выполнения всего ТЗ, не завершать работу только из-за dev-сборки. В момент создания пакета пользователь отдельно запросил перенос в другой чат/аккаунт.

## Что открыть сначала
1. `SNAPSHOT.json` в корне ZIP: точный коммит, версия, результаты CI и хеши.
2. `SOURCE/BETA2_STATUS.md`: фактический статус всех 41 разделов.
3. `SOURCE/REQUIREMENTS_STATUS.json`: все 78 требований Beta 1. `acceptance_passed=false` нельзя превращать в true по наличию имени команды.
4. `SOURCE/HANDOFF/BETA2_REQUIREMENTS_01_20.md` и `BETA2_REQUIREMENTS_21_41.md`: ТЗ Beta 2. Первая часть извлечена из исходного чата, вторая — полный перечень из уточнения пользователя с нормализованным форматированием.
5. `SOURCE/HANDOFF/TECHNICAL_DECISIONS.md`, `KNOWN_ISSUES.md`, `NEXT_STEPS.md`, `IMPLEMENTED_API_DEV5.md`.
6. `REFERENCE/BETA1/`: весь найденный исходный пакет Beta 1, включая дизайн, 78 исходных критериев и четыре игровых проекта.

## Восстановление
GitHub: `https://github.com/Xpley-Prime/Liter-Studio`, ветка `v1.0-beta2-development`. Ветка создана от dev.6 `d1a40ba5c96ca231264f993b3bf2e57a35b1210e`. В момент начала этой работы main содержал 0.8; не заменять рабочую ветку старой main.

Онлайн:
```text
git clone --branch v1.0-beta2-development https://github.com/Xpley-Prime/Liter-Studio.git
cd Liter-Studio
git checkout <commit из SNAPSHOT.json>
npm ci
node tools/verify-beta2.cjs
```

Офлайн-копия истории в архиве:
```text
git clone --branch v1.0-beta2-development REPOSITORY.bundle Liter-Studio
cd Liter-Studio
git checkout <commit из SNAPSHOT.json>
```
Bundle содержит Git-историю, но не npm-пакеты: `npm ci` требует интернет или заранее подготовленный npm-кеш. Если Git недоступен, `SOURCE/` — полный снимок отслеживаемых исходников. Тест сравнения dev.6 (`beta2-api.cjs`) требует историю Git, поэтому предпочтителен clone из bundle.

Среда проверок: Windows, PowerShell, локально Node 24.13.0; Actions — Windows/Node 22. Browser tests используют установленный Edge, затем Chrome. Electron и playwright-core устанавливаются через package-lock. Для Linux/macOS потребуется установить подходящий браузер/адаптировать launch channel; не считать непроведённые платформенные тесты успешными.

Токены, пароли, .git credentials и пользовательские данные не включены. GitHub другого аккаунта может не иметь права push: работать в fork, сохранив коммит и историю. Отчёт о прежней успешной сборке не заменяет проверку изменённого кода.

## Проверки и сборка
`node tools/verify-beta2.cjs` — unit + браузерные интеграции; результат и SHA исходников в `verification/results.json`.
`node tests/layout11.cjs` — 13 window/DPI сочетаний Electron.
`npm run dist:win` — Windows installer; затем `node tests/packaged-beta2.cjs` запускает упакованный EXE.
`.github/workflows/build.yml` публикует HTML, Windows installer и материалы проверок при push рабочей ветки. CI нового среза указан в `SNAPSHOT.json`.

Не устанавливать installer в пользовательскую систему ради теста без необходимости: он может заменить установленную Studio. Проверка unpacked EXE и чистая установка — разные тесты. При сборке локально electron-builder ранее упирался в symlink из winCodeSign archive. Был применён task-local builder cache с Windows-файлами архива без `darwin`; защиты Electron не отключались. Actions собирает штатно.

## Контекст пользователя
Русский синтаксис, обратная совместимость, PS1-эстетика, зелёный утверждённый UI, sandbox/contextIsolation/webSecurity обязательны. Никаких заглушек и декоративных кнопок. Все игровые системы доступны через публичный API. Регулярные регрессии, реальные игры, контрольные сборки. Не поднимать лимиты без оптимизации/замеров. Не считать SwiftShader физическим GPU, автосценарий ручным прохождением, build kit готовым EXE/APK.

Прежняя просьба уложиться в 33% трафика отменена пользователем. Не наследовать её как ограничение. Не запрашивать повторно разрешение на уже порученную разработку, ветку и публикацию контрольных сборок. При этом не объявлять всю Beta 2 завершённой, пока матрица и критерии не подтверждены.
