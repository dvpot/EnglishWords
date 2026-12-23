# Task 005C — staging SQLite migration

**Статус:** двухэтапная staging migration завершена; schema sync подтверждён
**Актуализировано:** 2026-12-23 08:14 UTC (16:14 Asia/Singapore)
**Спецификация:** [Task 005C addendum, Review comment 7984571999](https://github.com/dvpot/EnglishWords/pull/10#issuecomment-7984571999)
**Рабочая ветка:** `task/005c-sqlite-migration`
**Staging source HEAD:** `037e446b17a9988dead39440a1abc7f3d8c6f912`

## Поддерживаемый metadata-only route

Закреплённый `@tgcloud/cli@0.3.0` поддерживает `tgcloud run <module>` с локальным handler/endpoint/task source без публикации. В `src/commands/run.js` CLI собирает локальный module space; `src/api/endpoints.js:47-55` отправляет source map в `POST /run`, не вызывая deploy и не читая deployed module state. Официальное руководство описывает запуск локальных файлов без публикации ([CLI `run`](https://core.telegram.org/bots/serverless/#run)).

SDK raw query поддерживается через `db.all()` и `sdk/db` SQL fragments ([официальная справка](https://core.telegram.org/bots/serverless/#the-sdk)). Для этой проверки создан временный локальный endpoint, содержащий только `SELECT` из `sqlite_schema` и `PRAGMA table_info/index_list/index_info`. CLI отправлял локальный module map только в `POST /run`; `POST /deploy` не вызывался. Target endpoint импортировал только SDK и не вызывал `db.run`, builder writes, Bot API, запросы к user tables или подсчёт строк. Локальный файл удалён после каждой проверки. Ни один deployed module не изменён.

## Preflight и staging deployment

Первый локальный запуск preflight отказал: staging worktree унаследовал Node.js 24.24.0 при закреплённом требовании 26.15.1. После запуска pinned Node.js 26.15.1 через `npm exec --package=node@26.15.1` повторный `staging:preflight` прошёл. Подтверждены: `TGCLOUD_TOKEN` отсутствует, npm 11.21.3, expected staging identity совпала, точный source HEAD, clean worktree и 162 static files с SHA-256 `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`. App ID и URL в отчёт не включены.

Перед migration read-only `fetch/status/diff` подтвердили revision 1, 13 modules, 162 static files up to date, clean source tree, webhook in sync и `No changes.`

## До migration: DB metadata и план

Metadata-only pre-check выполнил `SELECT` по `sqlite_schema` и `PRAGMA` для обеих целевых таблиц и индексов. `sqlite_schema` не содержала application objects; `table_info`, `index_list` и `index_info` вернули пустые результаты для `progress_generations`, `user_progress` и целевого индекса. Таблиц и пользовательских строк в SQLite не было; пользовательские записи не читались.

Повторный `tgcloud migrate --dry-run` показал ровно две safe `create_table` операции, обе со status `good`:

- `progress_generations`: PK `user_id`, `generation` default 0, `updated_at`, три CHECK constraints.
- `user_progress`: autoincrement PK `id`, UNIQUE `(user_id, entry_id)`, все девять CHECK constraints.

Иных изменений, таблиц или undocumented objects в плане не было. Индекс `user_progress_user_generation_due_idx` в create-table preview отдельно не отображался; его физическая проверка была перенесена на разрешённый второй этап.

## Migration и фактическая SQLite schema

Интерактивная `tgcloud migrate` повторно показала только те же две таблицы. После сверки SQL был подтверждён ровно один safe batch. Результат CLI: **Applied: 2, skipped: 0**. Команда не повторялась.

Metadata-only post-check подтвердил:

- `progress_generations`: ровно три колонки; `user_id` — PK; `generation` — NOT NULL с default 0; `updated_at` — NOT NULL; все три объявленных CHECK присутствуют; дополнительных индексов нет.
- `user_progress`: все 13 объявленных колонок; `id` — `INTEGER PRIMARY KEY AUTOINCREMENT`; `UNIQUE (user_id, entry_id)` присутствует в table DDL и как unique constraint autoindex по тем же двум колонкам; все девять объявленных CHECK присутствуют.
- `user_progress_user_generation_due_idx`: существует в `sqlite_schema` как `CREATE INDEX` на `user_progress`; `PRAGMA index_list` показал `unique=0`, `origin='c'`, `partial=0`; `PRAGMA index_info` вернул ровно и в нужном порядке `user_id`, `generation`, `due_at`.

Проверки читали только SQLite schema metadata; пользовательские строки не читались. Ручной SQL/index creation не выполнялся.

## После migration

`tgcloud migrate --dry-run` вернул `No schema changes. Database is in sync with the deployed tgcloud/schema.js.` Затем read-only `fetch/status/diff` подтвердили revision 1, 13 modules, 162 static files up to date, webhook in sync, clean working directory и `No changes.`

Повторный `tgcloud push`, BotFather configuration, webhook changes, Merge и production publication не выполнялись. Временный metadata endpoint удалён; staging source остался clean. Пользовательские/device тесты не запускались.
