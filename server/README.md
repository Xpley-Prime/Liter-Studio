# Liter Studio — сетевой runtime (промежуточный dev)

Нужен Node.js 20+ (проверена сборка на Windows Node.js 24, CI Node.js 22); пакет сборки содержит standalone liter-server.cjs, для него npm install не требуется. В исходном репозитории выполните npm ci и используйте node server/liter-server.cjs.

Запуск примера:
    node liter-server.cjs --host 127.0.0.1 --port 8765 --config network-arena.json

Из каталога репозитория:
    node server/liter-server.cjs --port 8765 --config server/network-arena.json

Откройте два экземпляра Сетевая арена.terproj (EXAMPLES/NETWORK_ARENA.terproj) или экспортированный HTML. Укажите ws://127.0.0.1:8765/liter, разные имена, нажмите «Войти». Кнопками двигайте персонажа, переключайте маяк в пределах расстояния, общайтесь. Сервер рассчитывает позиции и проверяет действия независимо от клиентов. /health возвращает статус протокола, не состояние комнат. Ctrl+C останавливает runtime.

Для хостинга укажите --host 0.0.0.0 или адрес интерфейса сознательно. Для удалённого использования настройте TLS reverse proxy WebSocket на /liter, публичный wss://.../liter, firewall и roomToken в конфиге. Для HTTPs страниц обычный ws:// может блокироваться самим браузером. Не публикуйте токен в HTML-коде; вводите/выдавайте его отдельно. Сетевой протокол не является полноценной системой учётных записей, DDoS-защитой, шифрованием или античитом. Истечение resume token по таймауту создаёт новую сессию.

--handler path.cjs загружает доверенный код владельца сервера, а не данные от клиента. Экспортирует необязательные синхронные validateAction(ctx,request), onAction(ctx,request), validateEvent(ctx,request), onEvent(ctx,request), onTick(ctx,dt), onError(error). validate* обязаны вернуть true для допуска. Context: room,tick,player,players(),entity(id),setProperty(id,key,value),moveEntity(id,{x,y,z},rotation?),animateEntity(id,name). Серверный код не скачивается клиентам; не загружайте неизвестный handler. Встроенный Studio loopback не принимает произвольный handler/путь.

Конфигурация JSON: tickHz 10..60, snapshotHz 5..tickHz, maxPlayers 2..32, maxRooms 1..32, resumeMs 1000..120000, speed 0.1..50, bounds {minX,maxX,minY,maxY,minZ,maxZ}, spawn {x,y,z}, roomToken, animations (список), entities (до 32), actions (до 32), events (до 32). См. network-arena.json: действие toggle/increment/set требует существующий типизированный property, target, range; события объявляют fields со строковым/числовым/логическим типом. Данные и rate ограничены, никакой клиентский пакет не может напрямую установить позицию, жизнь или свободное свойство сервера.

Локальный desktop API сеть_создай_сервер запускает только 127.0.0.1 и привязан к текущему запуску игры. На стороне браузера используйте внешний runtime.

