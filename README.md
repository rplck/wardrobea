<div align="center">

# 👔 WARDROBE OS

**Разработка REST API для интеллектуального подбора одежды с учётом погодных условий*
вещи · образы · история носки · вишлист · статистика · админ-панель

[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518.18-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![JWT](https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-F7B500?logo=jsonwebtokens&logoColor=white)](https://jwt.io)
[![Tests](https://img.shields.io/badge/tests-6%20passed-2EA44F)](#тесты)
[![Endpoints](https://img.shields.io/badge/endpoints-38-0A84FF)](#rest-api)

### 🌐 [Открыть работающее приложение](https://wardrobe-os-4rgv.onrender.com/) · 🛠 [Админ-панель](https://wardrobe-os-4rgv.onrender.com/admin.html) · 📚 [Документация API](docs/API.md)

[О проекте](#о-проекте) · [Архитектура](#архитектура) · [ER-диаграмма](#er-диаграмма) · [Безопасность](#безопасность) · [Роли и права](#роли-и-права-доступа) · [REST API](#rest-api) · [Быстрый старт](#быстрый-старт) · [Проверка работы](#проверка-работы) · [Соответствие ТЗ](#соответствие-тз) · [Сценарий для защиты](#сценарий-для-защиты)

</div>

---

## О проекте

Курсовая работа по профессиональному модулю **ПМ4 «Разработка браузерных приложений»**
Специальность **06130100 «Программное обеспечение (по видам)»**, ТОО «Колледж Хекслет», Алматы, 2026.

**Тема:** Разработка REST API для системы управления гардеробом.

**Автор:** _впишите ФИО и группу_

WARDROBE OS решает простую бытовую задачу: человек видит всё, что у него есть из одежды, собирает из этого образы, отмечает, что надел, и понимает, на что тратить деньги, а что лежит без дела. Серверная часть — полноценный REST API с аутентификацией, ролями и документацией. Поверх него работает готовый браузерный клиент и отдельная админ-панель.

## Возможности

| Раздел | Что умеет |
|---|---|
| 👕 **Гардероб** | Полный CRUD вещей: категория, цвет, сезон, бренд, цена, теги, заметки, фото, ссылка. Поиск, фильтры, сортировка, пагинация. Пометки «избранное» и «в стирке» |
| 🧥 **Образы** | Наборы вещей (связь «многие ко многим»), избранные образы |
| 📅 **История носки** | Кнопка «надел образ» создаёт запись и **атомарно** увеличивает счётчик носки у каждой вещи. Вещь в стирке надеть нельзя, один и тот же образ в один день дважды отметить нельзя |
| 🛒 **Вишлист** | Список желаемых покупок; кнопка «купил» одной транзакцией переносит позицию в гардероб |
| 📊 **Статистика** | Стоимость гардероба, распределение по категориям и сезонам, самые и наименее носимые вещи, **стоимость одной носки** |
| 🔐 **Аккаунты и роли** | Регистрация, вход, JWT, роли `user` и `admin`, строгое разделение чужих и своих данных |
| 🛠 **Админ-панель** | Отдельная страница `/admin.html`: обзор, пользователи, просмотр **всей** базы, выгрузка в JSON и CSV |
| 🧪 **Самопроверка** | Кнопка «Проверка ошибок API» прямо в интерфейсе гоняет тестовые запросы и показывает таблицу 200 / 401 / 403 / 404 / 409 |
| ☁️ **Деплой** | Автонастройка Render через `render.yaml`, точка входа для Vercel, Docker для базы |

Фронтенд (`public/index.html`) написан на чистом HTML, CSS и JavaScript без фреймворков и работает поверх этого API.

## Технологии

| Слой | Технология | Зачем |
|---|---|---|
| Среда выполнения | **Node.js ≥ 18.18**, ES Modules | Современный JavaScript без транспиляции |
| Сервер | **Express.js 4** | Маршрутизация и middleware |
| ORM | **Prisma 5** | Схема в `schema.prisma`, типобезопасные запросы, защита от SQL-инъекций |
| База данных | **PostgreSQL 14+** | Реляционная модель, внешние ключи, каскадное удаление |
| Аутентификация | **jsonwebtoken**, **bcryptjs** | JWT и хеширование паролей |
| Защита | **Helmet**, **express-rate-limit**, **cors** | Заголовки безопасности, лимит попыток входа, белый список источников |
| Тесты | **node:test** | Встроенный раннер, без лишних зависимостей |
| Инфраструктура | **Docker Compose**, **Render**, Git и GitHub | Воспроизводимый запуск и публикация |

## Архитектура

Код разделён по слоям. Каждый слой отвечает за одно: маршрут принимает запрос, middleware проверяет доступ и данные, контроллер отвечает по HTTP, сервис содержит бизнес-логику и запросы к базе.

```mermaid
flowchart TB
    CL["Браузерный клиент · Админ-панель · curl / REST Client"] -->|"HTTP + JSON, заголовок Bearer JWT"| MW

    subgraph Server["Express.js · src/"]
        MW["Helmet · CORS · JSON-парсер"] --> RT["routes/<br/>маршруты"]
        RT --> AUTH["requireAuth → requireRole<br/>проверка токена и роли"]
        AUTH --> VAL["validateBody<br/>белый список полей"]
        VAL --> CT["controllers/<br/>HTTP-слой"]
        CT --> SV["services/<br/>бизнес-логика"]
        SV -. исключение .-> EH["errorHandler<br/>единый формат ошибок, ответ 4xx / 5xx"]
    end

    SV --> PR["Prisma Client"]
    PR --> PG[("PostgreSQL")]
```

### Как проходит вход и защищённый запрос

```mermaid
sequenceDiagram
    autonumber
    actor U as Пользователь
    participant API as Express API
    participant DB as PostgreSQL

    U->>API: POST /api/auth/login {email, password}
    API->>DB: найти пользователя по email
    DB-->>API: пользователь + passwordHash
    API->>API: bcrypt.compare(пароль, хеш)
    alt пароль верный
        API-->>U: 200 {user, token}
    else неверный
        API-->>U: 401 Неверная почта или пароль
    end

    U->>API: GET /api/items + заголовок Authorization: Bearer token
    API->>API: jwt.verify(token)
    API->>DB: прочитать пользователя и его роль по id из токена
    alt токен недействителен или пользователь удалён
        API-->>U: 401
    else доступ есть
        API->>DB: выбрать записи WHERE userId = id из токена
        DB-->>API: строки
        API-->>U: 200 {data, meta}
    end
```

### Логика доступа к ресурсу

```mermaid
flowchart TD
    A(["Запрос к защищённому endpoint"]) --> B{"Есть заголовок<br/>Bearer-токен?"}
    B -- нет --> E401[/"401 Требуется авторизация"/]
    B -- да --> C{"Токен верный,<br/>пользователь существует?"}
    C -- нет --> E401
    C -- да --> D{"Раздел только для admin,<br/>а вы user?"}
    D -- да --> E403[/"403 Недостаточно прав"/]
    D -- нет --> F{"Запись найдена?"}
    F -- нет --> E404[/"404 Запись не найдена"/]
    F -- да --> G{"Запись ваша<br/>или вы admin?"}
    G -- нет --> E403b[/"403 Нет доступа к чужим данным"/]
    G -- да --> OK(["200 / 201 — ответ с данными"])
```

## ER-диаграмма

Пять сущностей (требование ТЗ: 3–5, включая `User`). Четыре из них связаны с `User` внешним ключом `userId`, две пары связаны «многие ко многим».

<p align="center">
  <img src="docs/er-diagram.svg" alt="ER-диаграмма WARDROBE OS: User, Item, Outfit, WearLog, WishItem" width="100%">
</p>

<p align="center"><sub>PK — первичный ключ, FK — внешний ключ, UK — уникальный. Если картинка не отображается: <a href="docs/er-diagram.png">PNG-версия</a> · <a href="docs/er-diagram.svg">SVG</a></sub></p>

Та же схема в Mermaid (GitHub рисует её сам):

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

**Как это хранится физически.** Связи «многие ко многим» Prisma реализует служебными таблицами, в каждой по два внешних ключа:

```mermaid
erDiagram
    Outfit ||--o{ _ItemToOutfit : "A → Outfit.id"
    _ItemToOutfit }o--|| Item : "B → Item.id"
    Item ||--o{ _ItemToWearLog : "B → Item.id"
    _ItemToWearLog }o--|| WearLog : "A → WearLog.id"

    _ItemToOutfit {
        uuid A FK
        uuid B FK
    }
    _ItemToWearLog {
        uuid A FK
        uuid B FK
    }
```

| Правило в схеме | Как реализовано |
|---|---|
| Уникальный email | `User.email @unique` |
| Каскадное удаление | `onDelete: Cascade` у всех связей с `User`: удалили пользователя, удалились его вещи, образы, история и вишлист |
| Защита от дублей в истории | `@@unique([userId, date, signature])`, повтор даёт **409** |
| Индексы под частые запросы | `Item(userId, category)`, `Outfit(userId)`, `WearLog(userId, date)`, `WishItem(userId)` |
| Идентификаторы | `Int autoincrement` у пользователей, `UUID` у остальных (id можно задать на клиенте, создание идемпотентно) |
| Фото | Хранятся как сжатый `data:image` в поле `TEXT` |

Исходник схемы: [`prisma/schema.prisma`](prisma/schema.prisma).

## Безопасность

| Угроза | Мера |
|---|---|
| Утечка паролей | Только `bcrypt` (10 раундов). Поле `passwordHash` **не выбирается** ни в одном запросе, его нет ни в одном ответе |
| Подбор пароля | `express-rate-limit`: 50 попыток входа и регистрации за 15 минут с одного адреса, дальше **429** |
| Определение существующих email | Одинаковый ответ «Неверная почта или пароль» и сравнение с эталонным хешем, даже если пользователя нет, поэтому время ответа не выдаёт наличие аккаунта |
| Подделка роли при регистрации | Поле `role` в теле регистрации игнорируется, роль всегда `user`. Админ назначается через `ADMIN_EMAIL` или другим админом |
| Устаревшая роль в токене | Роль берётся **из базы при каждом запросе**, а не из JWT. Смена роли и удаление пользователя действуют мгновенно |
| Доступ к чужим данным (IDOR) | Владелец определяется только по токену. `userId` из тела запроса не используется никогда. Чужая запись даёт **403**, несуществующая **404** |
| Mass assignment | Валидатор оставляет только разрешённые поля: `wears`, `userId`, `role` и прочее лишнее отбрасываются |
| Невалидные данные | Проверка типов, длин, перечислений, UUID и реальных календарных дат. Ответ **400** со списком полей |
| SQL-инъекции | Prisma параметризует все запросы |
| Секреты | `JWT_SECRET` обязателен, в production не короче 32 символов, иначе сервер не стартует. `.env` в `.gitignore` |
| Заголовки и источники | `Helmet`, отключён `X-Powered-By`, CORS только по белому списку |
| Раздувание тела запроса | Лимит 2 МБ (30 МБ только для импорта резервной копии), дальше **413** |
| Формулы в CSV | В выгрузке админ-панели значения, начинающиеся с `=`, `+`, `-`, `@`, экранируются, чтобы Excel не выполнил их как формулы |
| Опасные действия админа | Нельзя поменять роль или удалить самого себя |

## Роли и права доступа

| Действие | guest | user | admin |
|---|:--:|:--:|:--:|
| `GET /health`, `POST /auth/register`, `POST /auth/login` | ✅ | ✅ | ✅ |
| Свои вещи, образы, история носки, вишлист (CRUD), `/stats`, `/users/me` | ❌ 401 | ✅ | ✅ |
| Чужие данные | ❌ 401 | ❌ 403 | ✅ (`?userId=N`, `?all=true`) |
| `/admin/*`: пользователи, обзор, просмотр БД, выгрузка | ❌ 401 | ❌ 403 | ✅ |

Реализация: [`requireAuth`](src/middleware/requireAuth.js), [`requireRole`](src/middleware/requireRole.js), [`ownership.js`](src/services/ownership.js).

## REST API

Базовый адрес: `/api`. Все запросы и ответы в JSON. Защищённые запросы несут заголовок `Authorization: Bearer <JWT>`.
Всего **38 endpoint'ов**. Для каждого в [`docs/API.md`](docs/API.md) описаны метод, URL, назначение, параметры, доступ, заголовки, пример тела запроса и ответа, коды успеха и типичные ошибки. Готовые запросы для проверки лежат в [`api.http`](api.http) (расширение REST Client для VS Code).

| Группа | Метод и путь | Доступ | Назначение | Коды |
|---|---|:--:|---|---|
| **Служебные** | `GET /health` | все | Проверка работоспособности | 200 |
| **Аутентификация** | `POST /auth/register` | guest | Регистрация, роль всегда `user` | 201, 400, 409, 429 |
| | `POST /auth/login` | guest | Вход, выдача JWT | 200, 400, 401, 429 |
| | `GET /auth/me` | user, admin | Текущий пользователь | 200, 401 |
| **Профиль** | `PATCH /users/me` | user, admin | Имя и настройки | 200, 400 |
| | `DELETE /users/me/data` | user, admin | Очистить свои данные, аккаунт остаётся | 200 |
| | `POST /users/me/import` | user, admin | Импорт резервной копии (до 30 МБ) | 201, 400, 413 |
| **Вещи** ⭐ основная сущность | `GET /items` | user, admin | Список: `q`, `category`, `fav`, `laundry`, `sort`, `page`, `limit` | 200, 400 |
| | `GET /items/:id` | владелец, admin | Вещь вместе с образами (Prisma `include`) | 200, 400, 403, 404 |
| | `GET /items/:id/outfits` | владелец, admin | **Связанная сущность:** образы, куда входит вещь | 200, 403, 404 |
| | `POST /items` | user, admin | Создать вещь | 201, 400, 409 |
| | `PATCH /items/:id` | владелец, admin | Частичное обновление | 200, 400, 403, 404 |
| | `DELETE /items/:id` | владелец, admin | Удалить | 200, 403, 404 |
| **Образы** | `GET /outfits`, `GET /outfits/:id` | user, admin | Список и образ с полными данными вещей | 200, 403, 404 |
| | `POST /outfits` | user, admin | Создать из 1–12 своих вещей | 201, 400 |
| | `PATCH /outfits/:id`, `DELETE /outfits/:id` | владелец, admin | Изменить состав, удалить | 200, 400, 403, 404 |
| **История носки** | `GET /wear-logs` | user, admin | Записи, новые первыми | 200 |
| | `POST /wear-logs` | user, admin | «Надел образ»: запись + `wears + 1` в транзакции | 201, 400, 404, 409 |
| | `DELETE /wear-logs/:id` | владелец, admin | Отмена, `wears − 1` | 200, 403, 404 |
| **Вишлист** | `GET /wishlist`, `GET /wishlist/:id` | user, admin | Список и одна позиция | 200, 403, 404 |
| | `POST /wishlist` | user, admin | Добавить желаемое | 201, 400 |
| | `PATCH /wishlist/:id`, `DELETE /wishlist/:id` | владелец, admin | Изменить, удалить | 200, 400, 403, 404 |
| | `POST /wishlist/:id/purchase` | владелец, admin | «Купил»: перенос в гардероб (транзакция) | 201, 403, 404 |
| **Статистика** | `GET /stats` | user, admin | Итоги, топы, стоимость одной носки | 200 |
| **Админ: пользователи** | `GET /admin/users`, `GET /admin/users/:id` | admin | Список с пагинацией и счётчиками, один пользователь | 200, 403, 404 |
| | `PATCH /admin/users/:id/role` | admin | Сменить роль | 200, 400, 404 |
| | `DELETE /admin/users/:id` | admin | Удалить пользователя со всеми данными (каскад) | 200, 400, 404 |
| **Админ: база данных** | `GET /admin/overview` | admin | Сводка для панели | 200 |
| | `GET /admin/db`, `GET /admin/db/:table`, `GET /admin/db/:table/:rowId` | admin | Список таблиц, строки с поиском и пагинацией, запись целиком | 200, 400, 404 |
| | `GET /admin/export`, `GET /admin/export/:table` | admin | Скачать всю базу (JSON) или таблицу (CSV) | 200, 404 |

### Формат ответов

```jsonc
// успех
{ "data": { "id": "…", "name": "Белая футболка" } }

// список с пагинацией
{ "data": [ … ], "meta": { "total": 42, "page": 1, "limit": 100 } }

// ошибка (единый формат для всех кодов)
{ "error": { "status": 400, "message": "Ошибка валидации",
             "details": [ { "field": "category", "message": "Категория: допустимо: Верхняя одежда, Футболки, Лонгсливы, …" } ] } }
```

### HTTP-статусы

| Код | Когда |
|:--:|---|
| **200**, **201** | Успех, создание |
| **400** | Ошибка валидации, неверный формат id, вещь в стирке |
| **401** | Нет токена, токен неверный или истёк, пользователь не найден |
| **403** | Недостаточно прав или чужая запись |
| **404** | Запись или маршрут не найдены |
| **409** | Конфликт: email занят, образ уже отмечен в этот день |
| **413** | Слишком большое тело запроса |
| **429** | Слишком много попыток входа |
| **500** | Внутренняя ошибка (подробности только в логе сервера) |

### Пример: создать вещь

```http
POST /api/items
Authorization: Bearer <JWT>
Content-Type: application/json

{ "name": "Шапка", "category": "Аксессуары", "color": "Серый", "season": "Зима", "brand": "Nike", "price": 5000 }
```

Ответ `201 Created`:

```json
{ "data": { "id": "6f1c…", "userId": 2, "name": "Шапка", "category": "Аксессуары", "color": "Серый",
            "season": "Зима", "brand": "Nike", "price": 5000, "tags": [], "wears": 0,
            "fav": false, "laundry": false, "createdAt": "2026-12-09T10:00:00.000Z" } }
```

## Быстрый старт

Выберите один из трёх вариантов.

| Вариант | Что нужно | Команды |
|---|---|---|
| **A. Одной командой** (проще всего) | Только Node.js | `npm install` · `npm install embedded-postgres` · `npm run local` |
| **B. Docker для базы** | Node.js и Docker | `docker compose up -d`, дальше шаги 3–5 ниже |
| **C. Своя PostgreSQL** | Node.js и PostgreSQL 14+ | Шаги 1–5 ниже |

**Вариант A** сам скачает встроенный PostgreSQL, создаст базу и таблицы, загрузит тестовые данные и запустит сайт на http://localhost:3000. Данные лежат в папке `.pgdata` (в Git не попадает), файл `.env` не нужен.

### Полная установка шаг за шагом

**1. Что установить**

- [Node.js 18.18+](https://nodejs.org), проверка: `node -v`
- [PostgreSQL 14+](https://www.postgresql.org/download/) или Docker
- [Git](https://git-scm.com/downloads)

**2. База данных**

Через Docker (создаст базу `wardrobe_os`, пользователя `wardrobe`, пароль `change_me`):

```bash
docker compose up -d
```

Или в своей PostgreSQL:

```sql
CREATE USER wardrobe WITH PASSWORD 'change_me';
CREATE DATABASE wardrobe_os OWNER wardrobe;
```

**3. Проект и конфигурация**

```bash
git clone <ссылка на репозиторий>
cd <папка проекта>
npm install                  # заодно выполнит prisma generate
cp .env.example .env         # в Windows PowerShell: copy .env.example .env
```

Откройте `.env`, задайте `DATABASE_URL` и `JWT_SECRET`. Секрет генерируется так:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**4. Prisma: таблицы и тестовые данные**

```bash
npx prisma migrate dev --name init   # создаёт таблицы и папку prisma/migrations (её нужно закоммитить)
npm run db:seed                      # тестовые аккаунты и данные
```

Быстрая альтернатива без миграций: `npm run db:push`.

**5. Запуск**

```bash
npm run dev      # с автоперезапуском
npm start        # обычный запуск
```

| Адрес | Что там |
|---|---|
| http://localhost:3000 | Браузерный клиент |
| http://localhost:3000/admin.html | Админ-панель |
| http://localhost:3000/api | API |
| http://localhost:3000/api/health | Проверка работоспособности |

### Тестовые аккаунты (после `db:seed`)

| Роль | Email | Пароль |
|---|---|---|
| admin | `admin@wardrobe.local` | `Admin12345` |
| user | `user@wardrobe.local` | `User12345` |

Пароли задаются в `.env` (`SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD`). Только для разработки и демонстрации.

### Скрипты npm

| Команда | Действие |
|---|---|
| `npm run dev` | Запуск с автоперезапуском |
| `npm start` | Запуск |
| `npm run local` | Всё в одном: встроенная PostgreSQL, таблицы, seed, сервер |
| `npm run db:migrate` · `db:deploy` · `db:push` | Миграции, применение миграций, быстрая синхронизация схемы |
| `npm run db:seed` | Тестовые данные |
| `npm run db:studio` | Prisma Studio, просмотр базы в браузере |
| `npm test` | Unit-тесты |

## Переменные окружения

| Переменная | Обязательна | Назначение |
|---|:--:|---|
| `DATABASE_URL` | ✅ | Строка подключения: `postgresql://USER:PASS@HOST:5432/DB?schema=public` |
| `JWT_SECRET` | ✅ | Секрет подписи токенов, в production не короче 32 символов |
| `JWT_EXPIRES_IN` | | Срок жизни токена, по умолчанию `7d` |
| `PORT` | | Порт, по умолчанию `3000` |
| `NODE_ENV` | | `development` или `production` |
| `CORS_ORIGIN` | | Разрешённые источники через запятую. Пусто означает только тот же origin |
| `ADMIN_EMAIL` | | Почты (через запятую), которые при входе получают роль `admin` |
| `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD` | | Пароли тестовых аккаунтов для `db:seed` |
| `SEED_DEMO` | | Только для Render: `true` загружает тестовые данные при сборке |

Образец: [`.env.example`](.env.example). Сам `.env` в репозиторий не попадает.

## Проверка работы

Сценарий ниже работает в Git Bash, macOS и Linux. В Windows без Bash удобнее открыть [`api.http`](api.http) в VS Code с расширением REST Client.

```bash
B=http://localhost:3000/api

# 1. Регистрация. Роль всегда user, даже если передать role: admin → 201
curl -s -X POST $B/auth/register -H 'Content-Type: application/json' \
  -d '{"name":"Тест","email":"test@example.com","password":"Test12345","role":"admin"}'

# 2. Вход и получение JWT → 200
TOKEN=$(curl -s -X POST $B/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"user@wardrobe.local","password":"User12345"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).data.token")

# 3. CRUD вещей
curl -s $B/items -H "Authorization: Bearer $TOKEN"                                   # список → 200
curl -s -X POST $B/items -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Шапка","category":"Аксессуары","color":"Серый","season":"Зима"}'      # создать → 201
curl -s $B/items/<id> -H "Authorization: Bearer $TOKEN"                              # по id + образы → 200
curl -s -X PATCH $B/items/<id> -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"fav":true}'                              # изменить → 200
curl -s -X DELETE $B/items/<id> -H "Authorization: Bearer $TOKEN"                    # удалить → 200

# 4. Связанная сущность: образы, куда входит вещь → 200
curl -s $B/items/<id>/outfits -H "Authorization: Bearer $TOKEN"

# 5. Проверка ошибок
curl -i $B/items                                                  # без токена → 401
curl -i $B/admin/users -H "Authorization: Bearer $TOKEN"         # user в админском разделе → 403
curl -i $B/no-such-route                                          # → 404
# войти как admin@wardrobe.local и повторить admin-запрос → 200
```

**В интерфейсе.** Войдите на сайт → «Настройки» → «Аккаунт» → **«Проверка ошибок API»**. Приложение само отправит тестовые запросы и покажет таблицу: код ответа, ожидаемый код по ТЗ, ✓ или ✗ и тело ответа сервера.

| Проверка | Ожидается |
|---|:--:|
| `GET /api/health` | 200 |
| `GET /api/items` без токена | 401 |
| `GET /api/items` с неверным токеном | 401 |
| `POST /api/auth/register` с пустыми данными | 400 |
| `POST /api/auth/register` с занятой почтой | 409 |
| Несуществующий маршрут | 404 |
| `GET /api/admin/users` от user | 403 |
| `GET /api/admin/users` от admin | 200 |

Чтобы показать и 403, и 200: выполните проверку под `user@wardrobe.local`, затем под админом. Любая ошибка на сайте показывается карточкой с цветным кодом и понятным текстом. В браузере детали видны на вкладке Network (F12), на сервере в логах.

## Тесты

```bash
npm test
```

Unit-тесты на `node:test` (6 тестов) не требуют базы данных. Они проверяют самые уязвимые места валидации: роль из тела регистрации игнорируется, слабый пароль и неверный email дают 400, `wears` и `userId` отбрасываются (защита от mass assignment), неверная категория, тип цены и пустой PATCH дают 400, UUID и реальность календарных дат. Файл: [`tests/validate.test.js`](tests/validate.test.js).

Интеграционная проверка всех кодов ответов на живом сервере — кнопка «Проверка ошибок API» и файл [`api.http`](api.http).

## Админ-панель

Отдельная страница `/admin.html` в том же стиле, что и сайт (светлая и тёмная тема). Вход под аккаунтом с ролью `admin`. Обычному пользователю панель покажет 403.

| Вкладка | Что внутри |
|---|---|
| **Обзор** | Число пользователей и админов, новые за 7 дней, вещи, образы, записи носки, вишлист, суммарная стоимость, размер базы, топ категорий, последние регистрации |
| **Пользователи** | Поиск по имени, email или id, смена роли, удаление, переход к данным конкретного человека |
| **База данных** | Все таблицы (пользователи, вещи, образы, история, вишлист) с поиском и пагинацией. Клик по строке открывает запись целиком, вместе с фото |
| **Экспорт** | Вся база одним JSON-файлом (с фото или без) и отдельные таблицы в CSV для Excel |

Сама страница не содержит данных: всё приходит через `/api/admin/*`, где требуются JWT и роль admin. Хеши паролей не показываются и не выгружаются.

## Публикация в интернете

Работающая версия: **https://wardrobe-os-4rgv.onrender.com/**

1. Загрузите проект на GitHub (в корне должны лежать `package.json` и `render.yaml`).
2. На [render.com](https://render.com) войдите через GitHub → **New → Blueprint** → выберите репозиторий → **Apply**.
3. Через несколько минут сайт будет доступен. Таблицы и тестовые аккаунты создаются автоматически при сборке, healthcheck идёт на `/api/health`.
4. Чтобы стать админом на своём сайте, добавьте переменную `ADMIN_EMAIL` со своей почтой.
5. Бесплатный тариф «засыпает» без запросов (первое открытие до минуты), а бесплатная база Render живёт 30 дней. Для постоянной базы возьмите бесплатный PostgreSQL на [neon.tech](https://neon.tech) и вставьте его строку подключения в `DATABASE_URL`.
6. После показа проекта поставьте `SEED_DEMO=false` и смените пароли тестовых аккаунтов.

Для Vercel точка входа лежит в [`api/index.js`](api/index.js): вся Express-аппа работает как одна serverless-функция.

## Структура проекта

```text
.
├── prisma/
│   ├── schema.prisma        # структура БД
│   └── seed.js              # тестовые данные
├── src/
│   ├── config/              # env, клиент Prisma, константы
│   ├── routes/              # маршруты: auth, users, items, outfits, wearLogs, wishlist, stats, admin
│   ├── controllers/         # HTTP-слой: разбор запроса, статус ответа
│   ├── services/            # бизнес-логика и запросы Prisma
│   ├── middleware/          # requireAuth, requireRole, validate, errorHandler, notFound
│   ├── validators/          # схемы валидации тел запросов
│   ├── utils/               # HttpError, asyncHandler, validate, csv
│   ├── app.js               # сборка Express-приложения
│   └── server.js            # запуск и корректное завершение
├── public/
│   ├── index.html           # браузерный клиент
│   └── admin.html           # админ-панель
├── api/index.js             # точка входа для Vercel
├── scripts/local.js         # запуск «всё в одном» без установки PostgreSQL
├── tests/                   # unit-тесты (node:test)
├── docs/
│   ├── API.md               # документация всех endpoint'ов
│   └── er-diagram.svg|png   # ER-диаграмма
├── api.http                 # готовые запросы (VS Code REST Client)
├── docker-compose.yml       # PostgreSQL в Docker
├── render.yaml              # автонастройка Render
├── .env.example             # образец конфигурации
└── .gitignore               # .env, node_modules и .pgdata не публикуются
```

## Соответствие ТЗ

| Пункт ТЗ | Требование | Где реализовано |
|:--:|---|---|
| 3.1 | JavaScript ES Modules, Node.js, Express, Prisma, PostgreSQL, Git и GitHub | [`package.json`](package.json) (`"type": "module"`), [`src/`](src), [`prisma/`](prisma) |
| 3.2 | Полный CRUD основной сущности, связанная сущность, `include`/`select` | `/api/items` (5 методов), `GET /items/:id` с `include`, `GET /items/:id/outfits` |
| 3.3 | JSON, проверка полей и типов, централизованные ошибки, коды 200, 201, 400, 401, 403, 404, 500, 409 | [`utils/validate.js`](src/utils/validate.js), [`validators/`](src/validators), [`middleware/errorHandler.js`](src/middleware/errorHandler.js) |
| 3.4 | Модель `User`: уникальный email, имя, роль, хеш пароля. Регистрация даёт только `user` | `model User` в схеме, [`auth.service.js`](src/services/auth.service.js) |
| 3.5 | `register`, `login`, безопасная проверка пароля, JWT, `requireAuth`, `requireRole` | [`auth.routes.js`](src/routes/auth.routes.js), [`middleware/`](src/middleware) |
| 3.6 | Права guest, user, admin. `userId` клиента не доверяется. Нет `passwordHash` и секретов в ответах | [`ownership.js`](src/services/ownership.js), белые списки валидаторов, `select` без хеша |
| 3.7 | Разделение на routes, controllers, services, middleware, config | [`src/`](src) |
| 3.8 | `.gitignore`, `.env.example`, создание БД, тестовые данные, воспроизводимый запуск | Корень проекта, [`seed.js`](prisma/seed.js), [`docker-compose.yml`](docker-compose.yml), раздел «Быстрый старт» |
| 3.9 | ER-диаграмма с PK/FK и связями в README | Раздел «ER-диаграмма» |
| 4.1 | Документация каждого endpoint'а | [`docs/API.md`](docs/API.md) |
| 4.2 | README: Node.js и PostgreSQL, `.env`, Prisma, запуск, CRUD, JWT, проверка прав | Разделы «Быстрый старт», «Переменные окружения», «Проверка работы» |
| 4.3 | Репозиторий без `.env`, паролей, токенов и `node_modules` | [`.gitignore`](.gitignore) |
| 6.1 | Дополнительные задания | Rate limiting, Helmet, браузерный клиент, unit-тесты, Docker, развёртывание на Render и Vercel, healthcheck, админ-панель с выгрузкой БД |

### Критерии оценивания и где их смотреть

| Критерий | Баллы | Где смотреть |
|---|:--:|---|
| Проектирование предметной области и ER-диаграммы | 10 | «ER-диаграмма», [`schema.prisma`](prisma/schema.prisma) |
| REST API и полный CRUD | 20 | «REST API», [`docs/API.md`](docs/API.md), [`routes/`](src/routes) |
| Prisma ORM, PostgreSQL, связанные запросы | 15 | [`services/`](src/services): `include`, `select`, `$transaction`, `groupBy`, `aggregate` |
| Аутентификация: регистрация, хеширование, JWT | 15 | «Безопасность», [`auth.service.js`](src/services/auth.service.js) |
| Авторизация: роли и права доступа | 10 | «Роли и права доступа», [`requireRole.js`](src/middleware/requireRole.js) |
| Валидация, обработка ошибок и HTTP-статусы | 10 | «HTTP-статусы», [`errorHandler.js`](src/middleware/errorHandler.js), [`tests/`](tests) |
| Архитектура и качество кода | 5 | «Архитектура», «Структура проекта» |
| GitHub, README.md, воспроизводимость | 10 | «Быстрый старт», `docker-compose.yml`, `render.yaml`, `npm run local` |
| Демонстрация и ответы на вопросы | 5 | «Сценарий для защиты» |

## Сценарий для защиты

Порядок показа по п. 7.2 ТЗ. Для каждого шага указан ожидаемый результат.

| № | Что показать | Как | Результат |
|:--:|---|---|:--:|
| 1 | Регистрация, роль всегда `user` | `POST /auth/register` с `"role":"admin"` в теле | 201, роль `user` |
| 2 | Конфликт email | Тот же запрос повторно | 409 |
| 3 | Вход и JWT | `POST /auth/login` | 200 + токен |
| 4 | Запрос без токена | `GET /items` | 401 |
| 5 | Полный CRUD | `POST`, `GET` список, `GET :id`, `PATCH`, `DELETE` на `/items` | 201, 200, 200, 200, 200 |
| 6 | Связанная выборка | `GET /items/:id` (с образами) и `GET /items/:id/outfits` | 200 |
| 7 | Чужие данные | Запросить id вещи другого пользователя | 403 |
| 8 | Недостаточно прав | Под `user`: `GET /admin/users` | 403 |
| 9 | Административный доступ | Под `admin`: `GET /admin/users`, затем открыть `/admin.html` | 200 |
| 10 | Валидация и 404 | Создать вещь с неверной категорией; обратиться к несуществующему маршруту | 400, 404 |
| 11 | Бизнес-правила | Отметить один образ дважды за день; надеть вещь из стирки | 409, 400 |
| 12 | Всё сразу | «Настройки → Аккаунт → Проверка ошибок API» | таблица ✓ |

## Публикация в GitHub

`.env` и `node_modules` исключены через `.gitignore`. Для загрузки на Windows дважды щёлкните `upload-to-github.bat`: скрипт сам сделает коммит, проверит, что `.env` и `node_modules` не попали в репозиторий, и отправит код. Перед ручным `git push` проверьте `git status`: в коммит должны попасть `.env.example` и `prisma/migrations`, но не `.env`.

---

<div align="center">

**WARDROBE OS** · Курсовая работа по ПМ4 «Разработка браузерных приложений» · ТОО «Колледж Хекслет» · Алматы, 2026

</div>
