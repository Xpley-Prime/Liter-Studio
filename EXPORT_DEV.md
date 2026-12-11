# Экспорт игр — фактические возможности dev.65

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
| target | web / yandex / win / android / kit. UI открывает соответствующий маршрут экспорта, kit явно именован исходниками. |

HTML скачивается как самодостаточная игра с embedded assets, метаданными, favicon и стартовым экраном. Веб-версии Studio не доступны native builder/локальный сервер; выдаётся сообщение. HTML не включает редакторский код аддонов, профили, хранилище редактора или backup пакетов. Пользовательская иконка не меняет значок Studio.

Нативная сборка по-прежнему требует установленного toolchain: Windows Electron portable, Android Gradle/JDK/SDK35 debug. desktop/builder.cjs генерирует реальные файлы package.json, main.cjs, AndroidManifest.xml, build.gradle, MainActivity.java и иконку из сохранённых параметров, передаёт их штатным сборщикам. Результат "Готово" для EXE/APK только если файл существует; kit не считается бинарником. Для Windows в main остаются sandbox, contextIsolation, webSecurity, nodeIntegration=false. Android WebView остаётся с блокировкой сетевых загрузок и запрещённым файловым доступом. Платформенная сеть Android отдельно не принята.

Проверено tests/beta2-export-profiles.cjs: реальный HTML download, title/description/version, favicon PNG, загрузка, aspect 4:3 в окне 1000×600, низкий render width, фактический запуск и fullscreen там, где браузер разрешает; alpha паддинга/обрезки 0/255; оба профиля SDK, отказ invalid patch и отказ пользователя, сохранение/переоткрытие. Проверены сгенерированные Windows и Android files и совпадающие PNG. Бинарные EXE/APK именно этого сценария не собраны этим тестом. Yandex, оптимизация неиспользуемых ресурсов и полная приёмка нативных платформ остаются открытыми.



## PWA (dev.59)

В параметрах HTML включите PWA, затем «Экспорт выбранной платформы». Создаётся ZIP приложения: index.html, manifest.webmanifest, icon-192.png, icon-512.png, sw.js, build.json, README.txt. Используется deflate, если браузер поддерживает deflate-raw CompressionStream, иначе ZIP store. Иконка берётся из выбранного изображения с crop/pad; без картинки генерируется нейтральная первая буква названия. Распакуйте целиком в отдельный каталог HTTPS-хоста либо localhost HTTP. Каждый каталог имеет свою manifest identity (start_url) и scope/cache. Установка доступна через UI браузера или появившуюся реальную кнопку при beforeinstallprompt. Не открывайте PWA через file:// для установки: игра работает автономно, но SW не регистрируется.

После первой полной онлайн загрузки worker precache содержит HTML/manifest/icons. При offline reload игра запускается из cache, без сети; внешние сетевые возможности по-прежнему требуют подключения. Для обновления замените весь комплект, затем перезагрузите онлайн; build.json digest меняет SW URL, новый worker сначала кэширует весь комплект и только затем активируется. Старые cache удаляются строго в scope текущего app ID. При неполной загрузке текущая рабочая версия не уничтожается.

tests/beta2-pwa.cjs проверил настоящий ZIP, PNG 192/512, localhost installability errors=0, CDP PWA.install/getOsAppState/uninstall в изолированном временном профиле, file:// без регистрации, HTTP, offline reload и игровое действие, обновление и независимость второго каталога. Production HTTPS и физическое устройство не проверены.

## Яндекс Игры ZIP (dev.63)

Реализация SDK и API, тесты и ограничение production-приёмки: [YANDEX_DEV.md](YANDEX_DEV.md).

## Нативный export dev.64

Настоящий portable Windows EXE проверен, Windows builder без symlink privilege; Android pipeline ожидает фактического результата. Подробности [NATIVE_EXPORT_DEV.md](NATIVE_EXPORT_DEV.md).

## Безопасный SVG/PNG (dev.65)

В настройках экспорта «Импорт PNG / безопасного SVG» добавляет новый общий PNG ресурс и выбирает его, не заменяя существующий. PNG до 8 МиБ, 1..4096 на входе, raster max512. SVG до 256 КиБ: поддержаны статические формы/группы, path, gradient, clip/mask, text, локальный use и whitelist presentation/style. Запрещены script/event attrs, внешние URL/images, animation/filter, foreignObject, DTD/entities, stylesheet, неизвестные/циклические refs, excessive nodes/path/expansion. В проект не сохраняется исходный SVG, только raster PNG; общая загрузка SVG image data также canonicalizes с сохранением имени ресурса. Неподдерживаемый SVG импортируйте как предварительно экспортированный PNG. Проверены реальные gradient/use pixels, 13 refusal scenarios, отсутствие remote requests, crop/pad, v3, favicon/PWA и native kit.
