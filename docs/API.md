# Документация REST API WARDROBE OS

Базовый URL: `http://localhost:3000/api`. Все запросы и ответы — JSON (`Content-Type: application/json`).

**Заголовок авторизации** (везде, где доступ не «все»): `Authorization: Bearer <JWT>`.
**Формат успеха:** `{ "data": ... }` (списки с пагинацией — ещё `"meta": { "total", "page", "limit" }`).
**Формат ошибки:** `{ "error": { "status": 400, "message": "...", "details": [{ "field": "...", "message": "..." }] } }`.

**Типичные ошибки для всех защищённых endpoint'ов:** 401 — нет/неверный/просроченный токен; 403 — чужой ресурс или недостаточно прав; 404 — запись не найдена; 400 — ошибка валидации или id не UUID; 500 — ошибка сервера.
Идентификаторы вещей, образов, записей и вишлиста — UUID; пользователей — целое число.

---

## Служебные

### GET /health
Проверка работоспособности. Доступ: все. Ответ 200: `{ "status": "ok", "time": "2026-12-02T10:00:00.000Z" }`.

## Аутентификация

### POST /auth/register
Регистрация. Доступ: guest. Роль всегда `user` (поле `role` игнорируется).
Body: `{ "name": "Алия", "email": "aliya@example.com", "password": "Secret123" }` — name 1–60 симв.; email валидный, уникальный; пароль 8–72 симв., буквы и цифры.
Ответ **201**: `{ "data": { "user": { "id": 3, "email": "aliya@example.com", "name": "Алия", "role": "user", "settings": {}, "createdAt": "..." }, "token": "<JWT>" } }`
Ошибки: 400 (валидация), 409 (email занят), 429.

### POST /auth/login
Вход. Доступ: guest. Body: `{ "email": "aliya@example.com", "password": "Secret123" }`.
Ответ **200**: как при регистрации (`user` + `token`). Ошибки: 400, 401 («Неверная почта или пароль»), 429.

### GET /auth/me
Текущий пользователь. Доступ: user, admin. Ответ **200**: `{ "data": { "id", "email", "name", "role", "settings", "createdAt" } }`.

## Профиль

### PATCH /users/me
Изменить имя и настройки. Доступ: user, admin.
Body (любые поля): `{ "name": "Алия", "settings": { "theme": "dark", "city": 0, "params": { "h": "170", "w": "60", "f": "40" } } }` — theme: `system|light|dark`; city: `"auto"` или индекс.
Ответ **200**: `{ "data": <user> }`. Ошибки: 400.

### DELETE /users/me/data
Удалить все свои вещи, образы, историю и вишлист (аккаунт остаётся). Доступ: user, admin.
Ответ **200**: `{ "message": "Данные удалены", "data": { "wearLogs": 4, "outfits": 2, "items": 5, "wishlist": 1 } }`.

## Вещи — основная сущность (полный CRUD)

Объект вещи: `{ id, userId, name, category, color, season, brand, price, tags[], notes, wears, fav, laundry, photo, url, createdAt, updatedAt }`.
Категории: Верхняя одежда, Футболки, Лонгсливы, Свитера, Худи, Брюки, Джинсы, Обувь, Аксессуары. Сезоны: Весна, Лето, Осень, Зима, Демисезонный, Всесезонный.
`wears` изменить напрямую нельзя — только через `/wear-logs`.

### GET /items
Список своих вещей. Доступ: user, admin.
Query: `q` (поиск по названию/бренду/тегу), `category`, `laundry=true|false`, `fav=true|false`, `sort=new|name|price|wears`, `page`, `limit` (≤500, по умолчанию 100). Admin дополнительно: `userId=N` или `all=true`; user с чужим `userId` получает 403.
Ответ **200**: `{ "data": [ <item> ], "meta": { "total": 5, "page": 1, "limit": 100 } }`. Ошибки: 400 (неверная категория/sort).

### GET /items/:id
Вещь по id вместе с образами, куда она входит (Prisma `include`). Доступ: владелец, admin.
Ответ **200**: `{ "data": { ...item, "outfits": [ { "id": "...", "name": "Повседневный", "fav": true } ] } }`.

### POST /items
Создать вещь. Доступ: user, admin (владелец = токен).
Body: `{ "name": "Шапка", "category": "Аксессуары", "color": "Серый", "season": "Зима", "brand": "Nike", "price": 5000, "tags": ["зима"], "notes": "", "fav": false, "laundry": false, "photo": "", "url": "" }`. Обязательны `name`, `category`; необязательный `id` (UUID, для идемпотентного создания клиентом).
Ответ **201**: `{ "data": <item> }`. Ошибки: 400, 409 (такой id уже есть).

### PATCH /items/:id
Частичное обновление (любые поля из POST, кроме id). Доступ: владелец, admin.
Body: `{ "fav": true }`. Ответ **200**: `{ "data": <item> }`. Ошибки: 400 (пустое тело/неверные поля), 403, 404.

### DELETE /items/:id
Удалить вещь (исчезает и из образов). Доступ: владелец, admin.
Ответ **200**: `{ "message": "Вещь удалена", "data": { "id": "..." } }`.

### GET /items/:id/outfits
Связанная сущность: образы, содержащие вещь. Доступ: владелец, admin.
Ответ **200**: `{ "data": [ { "id", "name", "fav", "createdAt", "items": [ { "id", "name", "category" } ] } ] }`.

## Образы

Объект: `{ id, userId, name, fav, createdAt, items: [{ id, name, category, color }], itemIds: [...] }`.

### GET /outfits
Список своих образов. Доступ: user, admin (admin: `?userId=N`, `?all=true`). Ответ **200**: `{ "data": [ <outfit> ] }`.

### GET /outfits/:id
Образ с полными данными вещей. Доступ: владелец, admin. Ответ **200**: `{ "data": <outfit> }`.

### POST /outfits
Body: `{ "name": "Рабочий день", "fav": false, "itemIds": ["<uuid>", "<uuid>"] }` — `itemIds` обязательны (1–12), вещи должны принадлежать вам. Доступ: user, admin.
Ответ **201**: `{ "data": <outfit> }`. Ошибки: 400 (чужие/несуществующие вещи, валидация).

### PATCH /outfits/:id
Body как в POST (`itemIds` обязательны, полностью заменяют состав). Доступ: владелец, admin. Ответ **200**. Ошибки: 400, 403, 404.

### DELETE /outfits/:id
Доступ: владелец, admin. Ответ **200**: `{ "message": "Образ удалён", "data": { "id": "..." } }`.

## История носки

Объект: `{ id, userId, date: "YYYY-MM-DD", signature, createdAt, itemIds: [...] }`.

### GET /wear-logs
Список записей (новые первыми). Доступ: user, admin. Ответ **200**: `{ "data": [ <log> ] }`.

### POST /wear-logs
«Надеть образ»: создаёт запись и увеличивает `wears` у вещей (транзакция). Доступ: user, admin.
Body: `{ "outfitId": "<uuid>" }` **или** `{ "itemIds": ["<uuid>", ...] }`; необязательно `date` (YYYY-MM-DD, по умолчанию сегодня).
Ответ **201**: `{ "data": <log> }`. Ошибки: 400 (вещь в стирке / чужая / не указаны вещи), 409 («Этот образ уже отмечен в этот день»), 404 (образ не найден).

### DELETE /wear-logs/:id
Отменить запись, `wears` уменьшается. Доступ: владелец, admin. Ответ **200**: `{ "message": "Запись отменена", "data": { "id": "..." } }`.

## Вишлист

Объект: `{ id, userId, name, brand, size, price, currency: "₸"|"$", url, img, note, createdAt }`.

### GET /wishlist
Доступ: user, admin. Ответ **200**: `{ "data": [ <wish> ] }`.

### GET /wishlist/:id
Доступ: владелец, admin. Ответ **200**: `{ "data": <wish> }`.

### POST /wishlist
Body: `{ "name": "Stone Island худи", "brand": "Stone Island", "size": "M", "price": 180, "currency": "$", "url": "https://...", "img": "", "note": "" }`. Обязательно `name`. Ответ **201**. Ошибки: 400, 409.

### PATCH /wishlist/:id
Частичное обновление. Доступ: владелец, admin. Ответ **200**. Ошибки: 400, 403, 404.

### DELETE /wishlist/:id
Доступ: владелец, admin. Ответ **200**: `{ "message": "Удалено из вишлиста", "data": { "id": "..." } }`.

### POST /wishlist/:id/purchase
«Купил»: переносит позицию в гардероб (транзакция). Body (необязательно): `{ "category": "Худи", "color": "Серый" }`.
Ответ **201**: `{ "data": <item> }`. Ошибки: 403, 404.

## Статистика

### GET /stats
Доступ: user, admin. Ответ **200**: `{ "data": { "totalItems": 5, "totalValue": 179000, "wearLogs": 4, "byCategory": {...}, "bySeason": {...}, "mostWorn": [...], "leastWorn": [...], "costPerWear": [ { "id", "name", "value" } ] } }`.

## Администрирование (только admin)

Для роли `user` — **403**, без токена — **401**.

### GET /admin/users
Query: `page`, `limit`. Ответ **200**: `{ "data": [ { "id", "email", "name", "role", "createdAt", "_count": { "items", "outfits" } } ], "meta": {...} }`.

### GET /admin/users/:id
Ответ **200**: пользователь со счётчиками `items, outfits, wearLogs, wishlist`. Ошибки: 404.

### PATCH /admin/users/:id/role
Body: `{ "role": "admin" }` (`user|admin`). Ответ **200**: `{ "data": <user> }`. Ошибки: 400 (нельзя менять свою роль), 404.

### DELETE /admin/users/:id
Удаляет пользователя и все его данные (каскад). Ответ **200**: `{ "message": "Пользователь удалён", "data": { "id": 3 } }`. Ошибки: 400 (нельзя удалить себя), 404.

## Админ-панель (только admin, страница `/admin.html`)

Страница `public/admin.html` не содержит данных: всё приходит через эндпоинты ниже (JWT + роль admin, иначе 401/403). `passwordHash` нигде не возвращается и в выгрузку не попадает. Таблицы (`:table`): `users`, `items`, `outfits`, `wearLogs`, `wishlist`; неизвестная таблица — 404.

- `GET /admin/overview` — счётчики, новые пользователи за 7 дней, суммарная стоимость вещей, топ категорий, последние регистрации, размер БД.
- `GET /admin/db` — список таблиц и число записей в каждой.
- `GET /admin/db/:table?q=&userId=&page=&limit=` — строки таблицы (поиск, фильтр по владельцу, пагинация, limit ≤ 500). Фото в списках не отдаются.
- `GET /admin/db/:table/:rowId` — одна запись целиком (с фото).
- `GET /admin/export?photos=true|false` — вся база одним JSON-файлом (скачивание).
- `GET /admin/export/:table` — одна таблица в CSV (разделитель `;`, UTF-8 с BOM, открывается в Excel).
