# Task 005C — SQLite preview: root-cause analysis

**Статус:** BLOCKED; миграция не выполнялась
**Актуализировано:** 2026-12-23 04:59 UTC (12:59 Asia/Singapore)
**Review:** [7965102911](https://github.com/dvpot/EnglishWords/pull/10#issuecomment-7965102911), exact HEAD `8cd9a4036fdc2418a8e433917312adab37db56b6`
**Рабочая ветка:** `task/005c-sqlite-migration`
**Staging source HEAD:** `037e446b17a9988dead39440a1abc7f3d8c6f912`

## Staging preflight и deployment state

Повторный `staging:preflight` прошёл в отдельном staging worktree. `TGCLOUD_TOKEN` отсутствовал; использованы Node.js 26.15.1 и npm 11.21.3; чистота source tree, полный ожидаемый HEAD и payload совпали. Saved CLI identity соответствует staging App ID; числовой ID и credentials в отчёт не включены.

Ожидаемый release payload — 162 static files, SHA-256 `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`.

После read-only `tgcloud fetch` snapshot подтвердил revision 1 и 13 modules. `tgcloud status` подтвердил local revision 1, webhook in sync, чистый source tree и 162 static files up to date. `tgcloud diff` вывел `No changes.`

## CLI 0.3.0: путь preview от команды до вывода

Проверен установленный в staging worktree `@tgcloud/cli@0.3.0` и его исходник из lockfile-закреплённого пакета.

- `src/commands/migrate.js:83-89` для deployed schema вызывает `getMigrationStatus()`. `src/api/endpoints.js:102-105` определяет этот вызов как `GET /migrate`, возвращающий `{ db_changes }`. Использованный preview поэтому получает удалённый migration plan read-only.
- Ветка `--local` отдельно вызывает `applyMigration(..., { schema, dry_run: true })`; это `POST /migrate` по `src/api/endpoints.js:107-119`. Этот режим не использовался.
- `src/core/migration-flow.js:49-55` форматирует каждый элемент массива `db_changes` без фильтрации и завершает строкой `(dry-run — nothing was applied)`.
- Formatter знает `create_index`: он объявлен в `src/core/db-changes.js:23-26`, а SQL для него выводится в `src/core/db-changes.js:107-116`. При обычном применении CLI отправляет серверу IDs изменений, а не строит DDL: `src/core/migration-flow.js:259-266` вызывает `applyMigration` с `apply: ids`.

Повторный безопасный GET `/migrate` вернул верхнеуровневый ключ `db_changes` и ровно две записи. У обеих набор ключей `kind`, `sql`, `status`, `table`; обе имеют `kind: create_table`, `status: good` и относятся к `progress_generations` и `user_progress`. В ответе нет записи `create_index`, поля `index`/`indexes` или SQL `CREATE INDEX`. Значит отсутствие индекса нельзя объяснить только formatter: в полученном API response нет данных об операции, которую formatter мог бы показать.

Сверка table-level SQL с [tgcloud/schema.js](../../tgcloud/schema.js): `progress_generations` содержит PK `user_id`, `generation` с default `0`, `updated_at` и три объявленных CHECK (`user_id`, `generation`, `updated_at`). `user_progress` содержит объявленные колонки, autoincrement PK `id`, UNIQUE `(user_id, entry_id)` и все девять объявленных CHECK constraints. Вторичный индекс `(user_id, generation, due_at)` в плане не показан. Следовательно, ответ соответствует двум create-table changes и перечисленным constraints, но не подтверждает полный schema effect по индексу.

## SDK и объявление приложения

Синтаксис индекса присутствует в приложении: [tgcloud/schema.js](../../tgcloud/schema.js:29) объявляет `index('user_progress_user_generation_due_idx').on(t.userId, t.generation, t.dueAt)`. Локальная [SDK-справка](../../docs/tgcloud-sdk.md:73) описывает `index()` в callback третьего аргумента `table()`, а примеры на строках 158–170 включают обычные, expression и partial indexes.

Актуальная официальная документация Telegram Serverless, проверенная 2026-12-23, подтверждает поддержку `index()` в `table()` extras callback и говорит, что новый индекс является safe migration. Она описывает diff схемы с live database и `migrate --dry-run`, но не указывает, должен ли индекс новой таблицы присутствовать отдельной записью `create_index` либо входить в table-level migration ([Database: indexes and constraints](https://core.telegram.org/bots/serverless/#the-database), [Migrations](https://core.telegram.org/bots/serverless/#migrations), [`migrate --dry-run`](https://core.telegram.org/bots/serverless/#migrate)). Поэтому отсутствие отдельной записи не доказывает ни отсутствие поддержки индекса в SDK, ни то, что сервер его создаст.

## Причина и предел подтверждения

Это **не ограничение formatter и не отсутствие `index()` в SDK**. Установлено, что для текущего состояния migration-status API отдал для нового `user_progress` только table-level `CREATE TABLE` change, не раскрывая DDL или metadata объявленного вторичного индекса. Значит потеря информации происходит до formatter — на стороне server-provided migration plan/response. Однако это наблюдение не позволяет различить молчаливую агрегацию server-side planner, неполное описание response и то, что серверный executor включает index в `create_table`. Apply выполняется сервером по change IDs; реализация сервера недоступна в установленном CLI.

Поэтому сейчас нельзя отличить два варианта:

1. Серверный `create_table` применяет полную схему таблицы вместе с её индексами.
2. Серверный migration planner/executor не создаёт индекс при `create_table` и должен показать отдельный `create_index`.

Официальные docs подтверждают поддержку indexes и самостоятельных index migrations, но не описывают это различие. Называть ситуацию доказанным дефектом executor было бы спекуляцией. Точное заключение: **неподтверждённое поведение сервера при создании таблицы; preview API не даёт достаточной гарантии**.

## Что известно о существующих данных

Preview пометил и `progress_generations`, и `user_progress` как новые таблицы и не вернул `undocumented_table` objects. Это schema-level свидетельство, что в текущем плане целевые application tables отсутствуют; следовательно, записей в этих двух таблицах сейчас нет. Formatter CLI способен выводить `row_count` для `undocumented_table`, но таких записей в ответе нет.

Отдельного CLI query/count command нет. `db.$count()` и raw SQL описаны в SDK, но выполнять их через `tgcloud run` запрещено. Ни пользовательские строки, ни SQLite system catalog запросом не читались. Предыдущее подтверждение владельца об отсутствии активных пользователей само по себе не доказывает отсутствие исторических данных. Поэтому отчёт подтверждает отсутствие текущих целевых таблиц по migration metadata, но не заявляет, что проводился общий подсчёт всех записей или чтение SQLite metadata.

## Решение и bounded next step

**BLOCKED — `tgcloud migrate` не запускался.** Предыдущая авторизация разрешает его после подтверждения плана и условий по данным; preview подтверждает только две table-level операции, но не effect на secondary index. Поэтому согласованный gate на этом этапе не выполнен. Миграция не запускается автоматически по предложенному ниже обходному плану: это предложение требует отдельного согласования как замена текущему gate.

Практический двухфазный вариант без изменения schema/API приложения, если владелец отдельно согласует его:

1. Выполнить один create-only этап: применить ровно два уже показанных safe `create_table` changes и никакие другие. Не добавлять `DROP`, `ALTER`, ручной SQL или иные изменения. Этот шаг ещё не выполнялся.
2. После успешного create-only этапа проверить **только SQLite schema metadata**: `PRAGMA index_list('user_progress')`, затем при наличии имени — `PRAGMA index_info('user_progress_user_generation_due_idx')` и запись индекса в `sqlite_schema`. Проверить точное имя, таблицу и порядок колонок `user_id`, `generation`, `due_at`; строки пользователей не читать.
3. `@tgcloud/cli@0.3.0` не предоставляет отдельной read-only SQL-команды. Поэтому metadata query сейчас нельзя выполнить через CLI без `tgcloud run`, который запрещён. Перед create-only этапом нужен согласованный platform-supported read-only путь. После него повторный `migrate --dry-run` может показать отдельный `create_index`, но `No schema changes` само по себе доказывает только мнение planner, а не физическое наличие индекса.
4. Если metadata показывает, что точного индекса нет, согласовать и применить отдельно только его создание. Если planner показывает `create_index`, это отдельная migration operation; если не показывает — остановиться до согласования поддерживаемого platform execution route для ровно этого индекса. Не удалять/пересоздавать другие объекты и не повторять миграцию автоматически.

Удалённая schema пока out of sync с двумя новыми таблицами. Post-migration schema sync и повторная проверка deployment не выполнялись. Повторный push, `tgcloud run`, BotFather configuration, webhook changes, Merge и production publication не выполнялись. Пользовательские/device тесты не запускались.
