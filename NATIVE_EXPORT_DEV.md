# Нативный экспорт игры — dev.64 (промежуточно)

В Studio: Файл → Параметры экспорта игры → Windows EXE или Android APK (debug), затем соответствующая кнопка в окне сборки. В логах видны фактические команды, вывод инструментов, ошибка/отмена, размер и SHA-256 готового файла. «Исходники сборки» — отдельный режим, не EXE/APK. Каждый запуск использует отдельную папку Liter-build-*. Выбор Windows создаёт только Windows-проект, выбор Android — только Android-проект; kit для обеих платформ разрешён только при совместимости зависимостей с обеими платформами.

## Windows

Node.js 22+, npm; первая сборка требует доступа к официальным инструментам, повторная пользуется npm cache. Игровой пакет создаётся Electron 40.0.0 с electron-builder 26.18.0 и Windows toolset 1.1.0, независимо от упаковщика самой Studio. Старый упаковщик на обычной Windows без права создания символических ссылок не распаковывал универсальный winCodeSign 7z (симлинки macOS). Новый игровой toolset использует отдельную Windows ZIP-сборку. Это не отключение редактирования ресурсов и не отключение механизмов безопасности.

Проверенная локальная сборка: настоящий portable EXE 94 813 045 байт, игра версии 2.3.1; SHA-256 1b67e89658d0a074f9b178355ae86b37db7673c327ac55ba5f1c37e7ffadc56a. Приложение «Контрольная игра Литер», окно 960×600. EXE запущен, обработаны реальные клики, счёт 2 и координата объекта x=2; сворачивание заморозило игровые часы, восстановление сохранило состояние и позволило следующий игровой шаг. Windows ExtractAssociatedIcon подтвердил четыре контрольных цвета собственной иконки, а VersionInfo — имя игры. Проверены sandbox, contextIsolation, webSecurity, nodeIntegration=false, отсутствие require в игровом renderer. Случайные разрешения внешних устройств/переходы/новые окна заблокированы; pointer lock и fullscreen допускаются в основном игровом контексте. Тест использует локальный отладочный порт, заданный только тестовыми аргументами, не встроенную отладочную службу в экспортируемой игре.

Сборка сначала создаёт временный файл, проверяет PE-заголовок/размер, считает SHA и только затем публикует итоговый путь. Неправильный файл не объявляется готовым. Отмена проверена на реально запущенном процессе и дочернем процессе; оба завершены. EXE не считается подписанным релизом без отдельно настроенного сертификата.

## Android

JDK 17, Gradle 8.9, Android SDK 35. Минимальная версия SDK 24. Генерируется реальная Gradle-сборка с отдельным package ID, versionCode, versionName, ориентацией, темой и ресурсами. PNG используется в legacy launcher и в adaptive icon API 26+ с нейтральным фоном и отдельным foreground. На Android 30+ обрабатываются safe-area system bars/display cutout и immersive через WindowInsetsController. Background/focus вызывает общую паузу игрового runtime; WebView.onPause/resumeTimers и локальный Android assets. Без произвольного JavaScript bridge, file/content access выключен, сетевой доступ запрещён для этого офлайн-экспорта.

Debug APK проходит проверку ZIP/DEX/бинарного манифеста и фактического game.html до публикации. Release-подпись и публикация не реализованы этим режимом. Физический Android не проверен; отдельный workflow запускает настоящий Studio build, apksigner/aapt и устанавливает APK на Android 35 emulator, взаимодействуя с ним через реальные touch/доступность, не через injection скрипта. Результат зависит от фактического прохождения workflow и публикуется отдельно.

## Проверяемый пример

EXAMPLES/NATIVE_EXPORT_SHOWCASE.terproj — редактируемый v3 проект, выбранная собственная иконка и test metadata. tests/beta2-native-game.cjs создаёт ту же игровую сцену и проверяет её в Studio до сборки; затем запускает реальный output. tests/build.test.cjs проверяет ошибки, валидность generated main, ограничение платформ, реальный cancel process tree. tests/beta2-native-android.py — приёмка на эмуляторе; physical device в этот тест не входит.

## Фактический CI dev.64

[Windows game artifact](https://github.com/Xpley-Prime/Liter-Studio/actions/runs/48713373511/artifacts/16486424285) от точного 501c6fe8f677154168a0c6ae3241992e3bac88e4: native-windows success, EXE 94 818 619 байт, actual UI+IPC build/play/icon/minimize/security. native-android не дошёл до APK (setup-android default устаревший tools); emulator skipped. В dev.65 указан platform-tools явно. Не считать Android принятым.

## Фактический native CI dev.65

[Android debug APK](https://github.com/Xpley-Prime/Liter-Studio/actions/runs/48715390618/artifacts/16488640786), [Windows game](https://github.com/Xpley-Prime/Liter-Studio/actions/runs/48715390618/artifacts/16487707596). APK 510024 bytes, SHA-256 8698a2db0eaa24e2bca14d0985c6a489b147c69d164b1319a1d5d515597c6373. V2 signature Android Debug verified, aapt metadata, actual icon PNG pixels and compiled adaptive launcher, exact embedded HTML checked. Emulator did not reach install (binary not found by PATH); dev.66 uses SDK absolute path and detects process startup failure immediately. Physical device not tested.

## Native CI dev.66

[Android APK](https://github.com/Xpley-Prime/Liter-Studio/actions/runs/48717161131/artifacts/16488614221), [Windows game](https://github.com/Xpley-Prime/Liter-Studio/actions/runs/48717161131/artifacts/16487983913): оба native build job успешно. Emulator binary найден, но qemu не дошёл до запуска из-за отсутствующей host libpulse.so.0, exit 127. Dev.67 добавлена установка Linux runtime libraries и ldd preflight. APK runtime/physical device всё ещё открыто.
