# Telegram Serverless

Официальный справочник: [Telegram Serverless](https://core.telegram.org/bots/serverless/), [Telegram Mini Apps](https://core.telegram.org/bots/webapps), [Telegram Bot API](https://core.telegram.org/bots/api) и [Bot API changelog](https://core.telegram.org/bots/api-changelog). Повторная проверка официальных страниц выполнена 21.12.2026; локально закреплён `@tgcloud/cli` 0.3.0.

## Поддерживаемая модель

- Mini App hosting использует `tgcloud.jsonc` и `static.source: "dist"`. Telegram Serverless сообщает Main Mini App URL при push; текущий App ID не проверялся.
- Runtime запускается в изолированном V8 и импортирует только `sdk`/`sdk/*` и локальные JavaScript modules внутри `tgcloud/`. Node.js APIs, npm packages, filesystem и произвольные внешние сетевые запросы там не доступны. Для внешних HTTP calls у платформы есть SDK `fetch`.
- `endpoints/` принимает JSON objects. Вызов `Telegram.WebApp.Serverless.call` передаёт init data, которое платформа проверяет до выполнения endpoint и передаёт в `ctx.initData`. Серверный user ID берётся только из `ctx.initData.user.id`.
- Встроенная база — SQLite query builder и raw SQL через `db.run`, `db.get`, `db.all` и `db.values`. Документированы `ON CONFLICT`, `RETURNING`, индексы и CHECK constraints. Foreign keys не поддерживаются.
- Изменение кода/статических файлов через `tgcloud push` и применение схемы через `tgcloud migrate` — раздельные операции. `tgcloud run` выполняет реальный код с платформенной БД и может вызвать Bot API.
- Официальная Mini Apps документация также описывает DeviceStorage и CloudStorage. В Task 003 они не используются для authoritative progress; браузерное хранение также не включено.

## Реализация Task 003

Telegram endpoints: `getProgress`, `getNextEntry`, `saveReview`, `deleteProgress`. SDK raw SQL statement для rating делает условный UPSERT и возвращает изменённую строку. Это даёт atomic compare-and-swap без предположений о multi-statement transactions.

Для удаления поколение пользователя увеличивается атомарно до очистки строк предыдущего поколения. Этот gate блокирует старые revision и ABA после повторного создания прогресса; уборка отдельно удаляет только строки с меньшим generation. `progress_generations` сохраняет технический Telegram ID/generation после очистки. UI сообщает о сохраняемой технической строке; privacy notice подлежит итоговой проверке владельца до публикации.

Bot `/start` и `/help` используют Telegram Main Mini App deep link `https://t.me/<botusername>?startapp`, доступный после настройки Main Mini App в BotFather. Deep link сам по себе не подтверждает App ID или remote application. Для реального Telegram QA владелец должен подтвердить target identity и настройки.

## Безопасные локальные проверки

`npm run check` проверяет Node-based unit tests, SQLite concurrency tests, generated server catalog, runtime module imports, существующий static/content pipeline и browser QA. `node scripts/progress-browser-qa.mjs` использует локальный Vite и Telegram endpoint mock.

Не запускать `tgcloud push`, remote `tgcloud migrate`, `tgcloud run`, команды изменения webhook, Release, Deploy или публикацию без отдельного разрешения владельца. Локальная схема/checks не доказывают её применение или состояние удалённой БД.
