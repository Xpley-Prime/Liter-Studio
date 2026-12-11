# Экспорт игр — фактические возможности dev.58

Это промежуточный справочник. EXE/APK не считаются собранными только потому, что получены исходники сборки.

## Параметры проекта

Файл → Параметры экспорта игры. Сохранение изменяет exportSettings58 в .terproj; старые проекты без этих данных используют defaults. В HTML передаётся validated snapshot. Custom SDK profile объявляет платформу и возвращает только разрешённый patch настроек (см. ADDON_SDK_DEV.md).

| Поле | Значение |
|---|---|
| title, description | Название 1–60 и описание до 256 символов (без управляющих символов). Название окна/страницы, Android label, Windows productName (имя файла безопасно нормализуется). |
| version, versionCode | SemVer 0..9999 на компонент, optional prerelease, Android versionCode 1..2100000000. |
| id | Android/Windows app ID с точками, нижние латинские буквы, цифры, подчёркивание. |
| width, height | 320..3840 × 200..2160 (целые). Начальный размер окна Windows. fixedAspect=true — letterbox вокруг игрового viewport в HTML/Windows/Android. |
| fullscreen | Булево. HTML запрашивает fullscreen в клике начать (браузер может отказать); Windows BrowserWindow fullscreen, Android immersive theme/activity. |
| orientation | landscape / portrait / unspecified. Android manifest; HTML metadata, не принудительная блокировка браузера. |
| quality | low/standard/high: начальная ширина ретро-рендера 240/320/640, low выключает начальные тени. Скрипт игры может явно изменить ретро() и тени(). Это не полный benchmark профилей. |
| loadingText | Надпись экрана загрузки, 1..120. Закрывается после действительного restoreProject; ошибка показывает текст. |
| icon / iconMode | Имя изображения из ресурсов или пусто; pad (сохраняет пропорции, прозрачные поля) / crop (центрированный crop). Предпросмотр и конвертация в 256×256 PNG. HTML favicon; Windows electron-builder icon.png; Android drawable. Исходник не изменяется, reset выбирает «Без собственной иконки». |
| target | web / win / android / kit. UI открывает соответствующий маршрут экспорта, kit явно именован исходниками. |

HTML скачивается как самодостаточная игра с embedded assets, метаданными, favicon и стартовым экраном. Веб-версии Studio не доступны native builder/локальный сервер; выдаётся сообщение. HTML не включает редакторский код аддонов, профили, хранилище редактора или backup пакетов. Пользовательская иконка не меняет значок Studio.

Нативная сборка по-прежнему требует установленного toolchain: Windows Electron portable, Android Gradle/JDK/SDK35 debug. desktop/builder.cjs генерирует реальные файлы package.json, main.cjs, AndroidManifest.xml, build.gradle, MainActivity.java и иконку из сохранённых параметров, передаёт их штатным сборщикам. Результат "Готово" для EXE/APK только если файл существует; kit не считается бинарником. Для Windows в main остаются sandbox, contextIsolation, webSecurity, nodeIntegration=false. Android WebView остаётся с блокировкой сетевых загрузок и запрещённым файловым доступом. Платформенная сеть Android отдельно не принята.

Проверено tests/beta2-export-profiles.cjs: реальный HTML download, title/description/version, favicon PNG, загрузка, aspect 4:3 в окне 1000×600, низкий render width, фактический запуск и fullscreen там, где браузер разрешает; alpha паддинга/обрезки 0/255; оба профиля SDK, отказ invalid patch и отказ пользователя, сохранение/переоткрытие. Проверены сгенерированные Windows и Android files и совпадающие PNG. Бинарные EXE/APK именно этого сценария не собраны этим тестом. PWA, Yandex, оптимизация зависимостей и полная приёмка платформ остаются открытыми.

