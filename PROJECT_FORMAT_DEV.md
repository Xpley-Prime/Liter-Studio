# Формат проекта Liter Studio v3 — dev.60

Фактический формат .terproj: UTF-8 JSON, version=3, format="liter-studio-project". Внутри Studio и игрового runtime сохраняется совместимый нормализованный вид v2; codec преобразует его на границе чтения/записи. Старые v1/v2 читаются. Первый Save после открытия старого внешнего файла предлагается как копия *-v3.terproj; оригинал не изменяется. Каталог сохраняет v3 атомарно и оставляет предыдущие реальные байты в .bak; recovery открывает отдельную копию. Браузерный каталог использует транзакцию IndexedDB и backup store. Черновик восстановления может использовать внутренний v2 snapshot с ID. Dev.61: каталог IndexedDB v4 включает transactional trash; desktop .trash хранит исходные файлы и backup. Восстановление удалённой записи создаёт новую копию и новые IDs. extensions.cover — отдельная PNG preview 320×180, не игровой asset/иконка; удаляется из игрового экспорта.

## Верхний уровень

- version: 3; format: "liter-studio-project".
- project: {uid, name, displayName?, libraryUpdated?, sceneLibraryPresent, legacyId?, migrationWarnings?}. uid — UUID проекта.
- entryScriptUid / activeScriptUid: ссылки на записи scripts.
- scripts: [{uid,path,parts:[{text} или {resource:uid}]}]. Главный сценарий path="", вспомогательные пути не изменяются.
- scenes: [{uid,runtimeId,name,scriptUid,main?,version?,assets?,extensions?}]. Главная сцена runtimeId="главная", scriptUid=entryScriptUid; отдельные сцены имеют прежний игровой runtimeId и локальные assets. Ссылки игрового кода по старому id/имени продолжают работать.
- assets: общие записи [{uid,name,kind,data,extensions?,materials?,rig?,paint?}]. kind model/image/audio/font; data — прежний OBJ / data URL. materials — упорядоченные UUID-ссылки; rig и paint — отдельные UUID.
- resources: каталоги с собственными UUID:
  - materials: {uid,assetUid,slot,data} — каждый material slot.
  - animations: {uid,kind:"rig",assetUid,data,clips?} плюс отдельные {uid,kind:"skeletalClip",assetUid,name,data}; timeline — {uid,kind:"timeline",scriptUid,marker,block}.
  - paint: {uid,assetUid,data} — документ слоёв изображения.
  - gui / levels: {uid,kind:"gui"|"level",scriptUid,marker,block} — точные управляемые блоки GUI/уровня.
  - prefabs / particles / textureClips / audioEdits (если присутствовали): {uid,key,data}.
- settings: {controls,export?}. export — фактические параметры экспорта, см. EXPORT_DEV.md.
- addons: {lock?,storage?,backups?,storageId?}; прежний manifest/permissions/dependencies, версии, исходники и ресурсы аддонов.
- extensions: неизвестные безопасные поля прежнего проекта, например сторонние metadata, черновик аудиоредактора. Не исполняются автоматически.

Редактор извлекает из скрипта только явно отмеченные существующие managed blocks с валидной строкой данных. Ручной код не разбирается эвристически и не преобразуется; части складываются при чтении без перестановки. Некорректный блок при миграции остаётся текстом и выдаёт предупреждение. Согласованные LF/CRLF и неизменённый текст сохраняются. Смена ресурса по UI rename переносит его UUID; новый ресурс получает новый UUID. Копия проекта в каталоге получает новый проектный UID и отдельные ресурсные UID. Не используйте имя вместо uid в редакторских интеграциях. Runtime-команды на Литере по-прежнему принимают прежние имена/scene runtime IDs.

Ограничения: до 128 МБ сериализованного проекта, прежние лимиты ассетов и скриптов сохраняются. Дубликат UUID/пути/имени, чужой владелец или отсутствующая/неиспользованная ссылка, неизвестное структурное поле v3 и опасные ключи расширения — диагностика до применения проекта. Встроенный codec в index.html генерируется из engine/project-codec.cjs; desktop каталог использует тот же модуль. Экспорт игры не содержит внутренних ресурсов идентификации/миграционных предупреждений; совместимый runtime snapshot сохраняет нужные игровые данные.

Проверки: tests/beta2-project-codec.cjs (v1/v2, CRLF, stable IDs, отдельно material/clip, unknown поля, 9 повреждённых схем, native backup); tests/beta2-project-v3.cjs (реальное сохранение/скачивание и открытие, GUI/level/timeline, сцены/assets, prefab/particles, rename, игра, отказ неверной ссылки, Electron Save As старого проекта в копию). Четыре исходные игры --migrate-v3: сохранение копии, exact scripts/assets/controls, повторное открытие, прежние игровые действия, хэши исходных файлов не изменились.

