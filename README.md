# WARDROBE OS — REST API
https://wardrobe-os-4rgv.onrender.com/
Курсовая работа по ПМ4 «Разработка браузерных приложений».
**Тема:** Разработка REST API для системы управления гардеробом (вещи, образы, история носки, вишлист).

Стек: JavaScript (ES Modules), Node.js, Express.js, Prisma ORM, PostgreSQL, JWT, bcrypt, Git/GitHub.
Фронтенд (`public/index.html`) работает поверх этого API.

## ER-диаграмма

![ER-диаграмма](docs/er-diagram.svg)

Та же диаграмма в Mermaid (рендерится на GitHub):

```mermaid
erDiagram
    User ||--o{ Item : "владеет (userId FK)"
    User ||--o{ Outfit : "владеет (userId FK)"
    User ||--o{ WearLog : "владеет (userId FK)"
    User ||--o{ WishItem : "владеет (userId FK)"
    Outfit }o--o{ Item : "состоит из (m:n)"
    WearLog }o--o{ Item : "надетые вещи (m:n)"

    User {
        int id PK
        string email UK
        string name
        enum role "user | admin"
        string passwordHash
        json settings
        datetime createdAt
    }
    Item {
        uuid id PK
        int userId FK
        string name
        string category
        string color
        string season
        string brand
        float price
        string[] tags
        int wears
        bool fav
        bool laundry
        text photo
        string url
    }
    Outfit {
        uuid id PK
        int userId FK
        string name
        bool fav
    }
    WearLog {
        uuid id PK
        int userId FK
        string date "YYYY-MM-DD"
        string signature "UK вместе с userId и date"
    }
    WishItem {
        uuid id PK
        int userId FK
        string name
        string brand
        string size
        float price
        string currency
        string url
    }
```

Связи «многие ко многим» (`Outfit–Item`, `WearLog–Item`) Prisma хранит в служебных таблицах `_ItemToOutfit` и `_ItemToWearLog` (в каждой два FK). Схема — `prisma/schema.prisma`.

## Как загрузить на GitHub (проще всего)
1. Установите Git: https://git-scm.com/download/win
2. На github.com создайте **пустой** репозиторий (New repository, без README).
3. Дважды щёлкните `upload-to-github.bat`, вставьте ссылку на репозиторий. Скрипт сам сделает коммит, проверит, что `.env` и `node_modules` не попали в репозиторий, и отправит код.

## Быстрый запуск без установки PostgreSQL (для разработки)

```bash
npm install
npm install embedded-postgres
npm run local
```
Скрипт сам скачает встроенный PostgreSQL, создаст базу и таблицы, загрузит тестовые данные и запустит сайт на http://localhost:3000. Данные хранятся в папке `.pgdata` (в Git не попадает). `.env` для этого режима не нужен.

## Публикация сайта в интернете (Render)
1. Загрузите проект на GitHub (в корне репозитория должны лежать `package.json` и `render.yaml`).
2. На https://render.com войдите через GitHub → **New → Blueprint** → выберите репозиторий → **Apply**.
3. Через несколько минут сайт будет доступен по адресу вида `https://wardrobe-os.onrender.com`. Таблицы и тестовые аккаунты создаются автоматически при сборке.
4. Бесплатный тариф «засыпает» без запросов (первое открытие до минуты), а бесплатная база Render хранится 30 дней. Для постоянной базы возьмите бесплатный PostgreSQL на https://neon.tech и вставьте его строку подключения в переменную `DATABASE_URL`.
5. После показа проекта поменяйте `SEED_DEMO` на `false` и смените пароли тестовых аккаунтов.

## Структура проекта

```
prisma/        schema.prisma, seed.js
src/
  config/      env, prisma-клиент, константы
  middleware/  requireAuth, requireRole, validate, errorHandler, notFound
  routes/      маршруты
  controllers/ HTTP-слой (разбор запроса, статус ответа)
  services/    бизнес-логика и запросы Prisma
  validators/  схемы валидации тела запросов
  utils/       HttpError, asyncHandler, validate
public/        фронтенд (index.html)
docs/API.md    документация всех endpoint'ов
tests/         unit-тесты (node:test)
api.http       готовые запросы для проверки (VS Code REST Client)
```

## Установка и запуск

### 1. Что установить
- **Node.js 18.18+** (https://nodejs.org), проверка: `node -v`
- **PostgreSQL 14+** (https://www.postgresql.org/download/) **или** Docker.

### 2. База данных
Вариант А — Docker: `docker compose up -d` (создаст БД `wardrobe_os`, пользователь `wardrobe`, пароль `change_me`).

Вариант Б — свой PostgreSQL:
```sql
CREATE USER wardrobe WITH PASSWORD 'change_me';
CREATE DATABASE wardrobe_os OWNER wardrobe;
```

### 3. Проект
```bash
git clone <ссылка на репозиторий>
cd wardrobe-os-api
npm install
cp .env.example .env      # затем откройте .env и задайте DATABASE_URL и JWT_SECRET
```
`JWT_SECRET` сгенерировать: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### 4. Prisma: таблицы и тестовые данные
```bash
npx prisma migrate dev --name init   # создаёт таблицы и папку prisma/migrations (её нужно закоммитить)
npm run db:seed                       # тестовые аккаунты и данные
```
Быстрая альтернатива без миграций: `npm run db:push`.

### 5. Запуск
```bash
npm run dev     # или npm start
```
Сайт: http://localhost:3000 — API: http://localhost:3000/api — проверка: `GET /api/health`.

Тестовые аккаунты (после seed, пароли из `.env`): `admin@wardrobe.local` / `Admin12345` (admin), `user@wardrobe.local` / `User12345` (user).

### 6. Тесты
`npm test` — unit-тесты валидации (не требуют БД).

## Проверка работы (curl)

```bash
B=http://localhost:3000/api

# регистрация (роль всегда user, даже если передать role: admin)
curl -s -X POST $B/auth/register -H 'Content-Type: application/json' \
  -d '{"name":"Тест","email":"test@example.com","password":"Test12345","role":"admin"}'

# вход и получение JWT
TOKEN=$(curl -s -X POST $B/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"user@wardrobe.local","password":"User12345"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).data.token")

# CRUD вещей
curl -s $B/items -H "Authorization: Bearer $TOKEN"                                   # список
curl -s -X POST $B/items -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Шапка","category":"Аксессуары","color":"Серый","season":"Зима"}'     # создать (201)
curl -s $B/items/<id> -H "Authorization: Bearer $TOKEN"                              # по id + связанные образы
curl -s -X PATCH $B/items/<id> -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"fav":true}'
curl -s -X DELETE $B/items/<id> -H "Authorization: Bearer $TOKEN"

# 401 — нет токена
curl -i $B/items
# 403 — user пытается открыть админский раздел
curl -i $B/admin/users -H "Authorization: Bearer $TOKEN"
# admin: войти как admin@wardrobe.local и повторить запрос — 200
```
Полный набор запросов — в `api.http`; описание каждого endpoint'а — в `docs/API.md`.

## Как проверить ошибки (401, 403, 404 и др.)

**В интерфейсе.** Войдите на сайт → «Настройки» → «Аккаунт» → кнопка **«Проверка ошибок API»**. Приложение само отправит тестовые запросы и покажет таблицу: код ответа, ожидаемый код по ТЗ, ✓/✗ и тело ответа сервера.

| Проверка | Ожидаемый код |
|---|:--:|
| `GET /api/health` | 200 |
| `GET /api/items` без токена | 401 |
| `GET /api/items` с неверным токеном | 401 |
| `POST /api/auth/register` с пустыми данными | 400 |
| `POST /api/auth/register` с занятой почтой | 409 |
| Несуществующий маршрут | 404 |
| `GET /api/admin/users` от user / от admin | 403 / 200 |

Чтобы показать и 403, и 200 на защите: выполните проверку под `user@wardrobe.local`, затем под админом (почта из `ADMIN_EMAIL` или `admin@wardrobe.local`).

Любая ошибка при работе с сайтом показывается всплывающей карточкой с цветным кодом (401 и 403 — оранжевые, 400, 409 и 500 — красные/фиолетовые, 404 — серые) и понятным текстом.

**В браузере.** F12 → вкладка Network → красные запросы → Response. **На сервере.** Render → Logs.

## Матрица прав

| Действие | guest | user | admin |
|---|:--:|:--:|:--:|
| `POST /auth/register`, `POST /auth/login`, `GET /health` | ✅ | ✅ | ✅ |
| Свои вещи, образы, история носки, вишлист (CRUD), `/stats` | ❌ 401 | ✅ | ✅ |
| Чужие данные | ❌ | ❌ 403 | ✅ (`?userId=N`, `?all=true`) |
| `/admin/users` (список, роль, удаление) | ❌ 401 | ❌ 403 | ✅ |

Владелец ресурса определяется только по JWT; `userId` из тела запроса игнорируется. `passwordHash` не возвращается ни в одном ответе.

## HTTP-статусы

200, 201 — успех · 400 — ошибка валидации · 401 — нет/неверный токен · 403 — недостаточно прав · 404 — не найдено · 409 — конфликт (email занят, образ уже отмечен в этот день) · 413 — слишком большое тело · 429 — слишком много попыток входа · 500 — ошибка сервера.
Формат ошибки: `{ "error": { "status": 400, "message": "Ошибка валидации", "details": [{ "field": "...", "message": "..." }] } }`.

## Соответствие ТЗ

| Требование ТЗ | Где реализовано |
|---|---|
| 3.2 Полный CRUD, связанная сущность, include/select | `/api/items` (GET список, GET :id, POST, PATCH, DELETE); `GET /items/:id` и `/items/:id/outfits` — Prisma `include`/`select` |
| 3.3 JSON, валидация, централизованные ошибки | `utils/validate.js`, `validators/`, `middleware/errorHandler.js` |
| 3.4–3.5 User, register/login, JWT, requireAuth/requireRole | `services/auth.service.js`, `middleware/requireAuth.js`, `requireRole.js` |
| 3.6 Роли и права, нет доверия userId, нет passwordHash | `services/ownership.js`, whitelist-валидация, `select` без хеша |
| 3.7 routes/controllers/services/middleware/config | `src/` |
| 3.8 .gitignore, .env.example, БД, seed | корень проекта, `prisma/seed.js`, `docker-compose.yml` |
| 3.9 ER-диаграмма в README | раздел «ER-диаграмма» выше |
| Доп. задания | Helmet, rate limiting на вход, unit-тесты, Docker для БД, frontend |

## Публикация в GitHub
`.env` и `node_modules` исключены через `.gitignore`. Перед `git push` проверьте `git status`: в коммит должны попасть `.env.example` и `prisma/migrations`, но не `.env`.
