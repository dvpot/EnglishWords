# Telegram Serverless

Официальный справочник: [Telegram Serverless](https://core.telegram.org/bots/serverless/), [Telegram Mini Apps](https://core.telegram.org/bots/webapps), [Telegram Bot API](https://core.telegram.org/bots/api) и [Bot API changelog](https://core.telegram.org/bots/api-changelog). Официальные страницы повторно проверены 22.12.2026; локально закреплён `@tgcloud/cli` 0.3.0.

## Поддерживаемая модель

- Mini App hosting использует `tgcloud.jsonc` и `static.source: "dist"`. Telegram Serverless сообщает Main Mini App URL при push; текущий App ID не проверялся.
- В актуальном CLI проект привязывается к одному bot/app токеном `app<id>:<secret>`, который задаётся при `npx tgcloud login` и сохраняется в игнорируемом Git каталоге `.tgcloud/credentials`; CI может передать `TGCLOUD_TOKEN`. У каждого bot отдельная Serverless SQLite database. `tgcloud.jsonc` не выбирает окружение, поэтому staging требует отдельного staging bot/app и отдельного локального CLI state.
- CLI 0.3.0 — текущая закреплённая npm версия на 22.12.2026. Node.js runtime Telegram управляется платформой и не равен Node.js версии проекта. CLI требует Node.js 18+, а frontend/tooling проекта закреплены на Node.js 26.15.1 и npm 11.21.3. `tgcloud status`/`diff` работают offline по последнему CLI snapshot; `tgcloud fetch` проверяет текущее удалённое состояние, не меняя файлы.
- Полный `tgcloud push` атомарно отправляет runtime и указанный static build, зеркалит набор модулей (включая удаления) и не запускает сборку. Для Mini App сначала выполнить `npm run build:release`; `tgcloud.jsonc` направляет CLI на `dist`. `tgcloud migrate` отдельно применяет database schema; `tgcloud run` выполняет платформенный код с реальной DB и может вызвать Bot API. Ни один из этих remote commands не запускался в 005A.
- Runtime запускается в изолированном V8 и импортирует только `sdk`/`sdk/*` и локальные JavaScript modules внутри `tgcloud/`. Node.js APIs, npm packages, filesystem и произвольные внешние сетевые запросы там не доступны. Для внешних HTTP calls у платформы есть SDK `fetch`.
- `endpoints/` принимает JSON objects. Вызов `Telegram.WebApp.Serverless.call` передаёт init data, которое платформа проверяет до выполнения endpoint и передаёт в `ctx.initData`. Серверный user ID берётся только из `ctx.initData.user.id`.
- Встроенная база — SQLite query builder и raw SQL через `db.run`, `db.get`, `db.all` и `db.values`. Документированы `ON CONFLICT`, `RETURNING`, индексы и CHECK constraints. Foreign keys не поддерживаются.
- Изменение кода/статических файлов через `tgcloud push` и применение схемы через `tgcloud migrate` — раздельные операции. `tgcloud run` выполняет реальный код с платформенной БД и может вызвать Bot API.
- Mini Apps Bot API 9.0+ описывает DeviceStorage с отдельным bot-scoped локальным пространством до 5 MB на пользователя; CloudStorage остаётся отдельным механизмом. Они не заменяют Serverless SQLite для синхронизируемого прогресса. Browser-only режим использует origin-scoped `localStorage`, потому что вне Telegram DeviceStorage отсутствует.
- Bot API 8+ дополнительно предоставляет `safeAreaInset`, `contentSafeAreaInset`, `isActive` и lifecycle events. Приложение задаёт `viewport-fit=cover` и CSS `env(safe-area-inset-*)`; физическая проверка Telegram safe-area, клавиатуры и сворачивания остаётся Task 005 gate. В актуальном Mini App нет текстовых полей; keyboard overlap отмечается `N/A`, пока UI не добавит ввод.

## Реализация Task 003

Telegram endpoints: `getProgress`, `getNextEntry`, `saveReview`, `deleteProgress`. SDK raw SQL statement для rating делает условный UPSERT и возвращает изменённую строку. Это даёт atomic compare-and-swap без предположений о multi-statement transactions.

`deleteProgress` принимает `{ expectedGeneration, retryCleanupOnly? }`. Новый destructive call атомарно меняет generation только при точном совпадении expected generation и возвращает новое значение через `RETURNING`. UI до вызова сохраняет исходное поколение pending операции отдельно от `currentGeneration`. После CLEANUP_PENDING, неопределённого ответа или reload UI вызывает cleanup-only retry с тем же `expectedGeneration`: эта ветка запрещает generation bump, принимает только текущее поколение выше исходного и повторно удаляет строки `generation < currentGeneration`. Она сохраняет строки активного поколения даже если с момента исходного запроса было несколько поколений. Если response lost после полной очистки, retry безопасно удаляет ноль строк. Неуспешная проверка не сбрасывает и не перепривязывает marker. Второй SQL statement никогда не касается строк активного generation.

Официальный контракт подтверждает: `db.run` принимает raw SQL и именованные параметризованные значения, а его результат содержит `rowsAffected` и `rows` для `RETURNING`; `EndpointError(description, parameters)` передаёт код в `err.parameters`. Код не предполагает multi-statement transactions. Тесты `node:sqlite` воспроизводят statements и adapter shape; это не remote Telegram QA.

Privacy notice в UI, подтверждении и `/help` разъясняет бессрочное хранение технического numeric Telegram ID/generation, возможную задержку физического удаления строк после сбоя и отсутствие hard-delete endpoint. Browser localStorage существует отдельно, без Telegram ID, облачной синхронизации и связи с серверной SQLite; marker незавершённой Telegram очистки содержит только expectedGeneration. Browser-only SRS поддерживает один активный tab, так как localStorage не предоставляет cross-tab транзакцию read-modify-write/CAS и вкладки могут перезаписать изменения друг друга. Подробные сроки и границы см. в [privacy notice](PRIVACY.md).

Bot `/start` и `/help` используют Telegram Main Mini App deep link `https://t.me/<botusername>?startapp`, доступный после настройки Main Mini App в BotFather. Deep link сам по себе не подтверждает App ID или remote application. Для реального Telegram QA владелец должен подтвердить target identity и настройки.

## Безопасные локальные проверки

`npm run check` проверяет Node-based unit tests, SQLite concurrency tests, generated server catalog, runtime module imports, существующий static/content pipeline и browser QA. `node scripts/progress-browser-qa.mjs` использует локальный Vite и Telegram endpoint mock.

Для staging процедуры, rollback и Device QA см. [план Task 005](STAGING_AND_DEVICE_QA.md). Не запускать `tgcloud login`, `fetch`, `push`, `migrate`, `run`, команды изменения webhook, Release, Deploy или публикацию без отдельного разрешения владельца. Локальная схема/checks не доказывают её применение или состояние удалённой БД.
