# Task 005C — SQLite migration and metadata verification

**Статус:** BLOCKED на повторном identity preflight; миграция не выполнялась
**Актуализировано:** 2026-12-23 08:06 UTC (16:06 Asia/Singapore)
**Актуальная спецификация:** [Task 005C addendum, Review comment 7984571999](https://github.com/dvpot/EnglishWords/pull/10#issuecomment-7984571999)
**Рабочая ветка:** `task/005c-sqlite-migration`
**Staging source HEAD:** `037e446b17a9988dead39440a1abc7f3d8c6f912`

## Подтверждённый способ metadata-only проверки

Установленный `@tgcloud/cli@0.3.0` поддерживает `tgcloud run <module>`, исполняющий на платформе локальный module source без публикации. В `src/commands/run.js` CLI выбирает локальный handler/endpoint/task, собирает локальный module space и вызывает `runFunction`; `src/api/endpoints.js:47-55` отправляет source map в `POST /run`. Этот путь не вызывает deploy и не читает deployed module state. Официальное руководство также говорит, что `run` исполняет локальные файлы «without publishing them» ([CLI `run`](https://core.telegram.org/bots/serverless/#run)).

SDK поддерживает metadata-only SQL через `db.all()` и `sdk/db` SQL fragments. Поэтому узкий разрешённый способ — временный локальный endpoint, который содержит только:

- `SELECT type, name, tbl_name FROM sqlite_schema ...` для наличия application objects;
- `PRAGMA table_info(...)` для обеих целевых таблиц;
- `PRAGMA index_list('user_progress')` и `PRAGMA index_info('user_progress_user_generation_due_idx')`.

CLI передаст source map только в `/run`; он не будет публиковать endpoint. В target module не будет `db.run`, builder writes, Bot API calls, чтения таблиц приложения или подсчёта пользовательских строк. После одного запуска временный локальный файл удаляется. Синтаксис `db.all` с raw SQL подтверждён локальной и [официальной SDK-документацией](https://core.telegram.org/bots/serverless/#the-sdk). Проверка поддерживаемого способа выполнена по pinned CLI source и документации; сам metadata query в этой итерации ещё не запускался.

## Предыдущий staging snapshot

Предыдущий подтверждённый preflight на отдельном staging worktree прошёл на source HEAD `037e446b17a9988dead39440a1abc7f3d8c6f912`, Node.js 26.15.1 и npm 11.21.3. Он подтвердил identity, clean source tree и payload SHA-256 `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5` (162 static files). Read-only fetch/status/diff после первого staging push показали revision 1, 13 modules, 162 static files up to date, webhook in sync и `No changes.` Это исторический snapshot; текущие повторные проверки ещё не выполнены.

Предыдущий `migrate --dry-run` через deployed-schema `GET /migrate` возвратил только `create_table:progress_generations` и `create_table:user_progress`. У обеих записей были `kind`, `sql`, `status`, `table`; status — `good`. Не было `create_index`, `index`/`indexes` metadata или `CREATE INDEX`.

## Сверка schema и migration plan

`tgcloud/schema.js` объявляет:

- `progress_generations`: PK `user_id`, `generation` default 0, `updated_at`, 3 CHECK constraints;
- `user_progress`: autoincrement PK `id`, UNIQUE `(user_id, entry_id)`, 9 CHECK constraints и индекс `user_progress_user_generation_due_idx` по `(user_id, generation, due_at)`.

План table-level SQL содержит ожидаемые колонки, ключи и все 12 CHECK constraints. Вторичный индекс в preview не подтверждён. CLI formatter умеет показывать `create_index` и печатает все элементы `db_changes`; поэтому это не formatter omission. SDK `index()` поддерживается. Наблюдаемый пробел находится в данных server-provided migration plan/response; недоступный server executor не позволяет определить, входит ли индекс в `create_table`.

Официальные docs подтверждают, что новый индекс является safe migration, но не уточняют, отдельной ли записью или вместе с новой таблицей он применяется ([indexes and constraints](https://core.telegram.org/bots/serverless/#the-database), [migrations](https://core.telegram.org/bots/serverless/#migrations)).

## Текущее выполнение и gate

Владелец заменил прежнее требование подтвердить индекс до apply двухэтапным gate в comment 7984571999. После допустимого pre-check план разрешает ровно две safe `create_table` операции с ожидаемыми PK/UNIQUE/12 CHECK, без иных changes. Затем следует физически проверить обе таблицы и индекс metadata-only. Если индекс отсутствует — остановиться; ручное создание запрещено.

Повторный `staging:preflight` пока не запущен: требуется независимый числовой expected staging App ID. В текущем контексте его значение не указано. Получать expected ID из той же `.tgcloud/credentials` записи значило бы сверить identity с самой собой; это не подтверждает, что credential по-прежнему указывает на согласованный staging App. `TGCLOUD_TOKEN` в текущем shell отсутствовал, но этого недостаточно для identity gate.

До получения independent expected App ID не выполнялись `tgcloud fetch/status/diff`, migration dry-run, metadata `tgcloud run` или migration. Поэтому нет нового подтверждения текущей revision/modules, фактического DB object list или отсутствия иных таблиц. SQLite/user rows не читались. Никакая Serverless deployment/schema mutation не выполнялась.

После предоставления expected App ID продолжение требует повторить preflight, fetch/status/diff и dry-run; подтвердить staging identity, revision 1, 13 modules, 162 static files, clean diff и только две ожидаемые `create_table` операции. Затем выполнить один metadata-only pre-check, разрешить неопределённость по существующим таблицам/данным, и только при полном прохождении gates применить обе create-table операции один раз. После этого проверить `table_info`, DDL/12 checks, PK/UNIQUE, `index_list/index_info`, schema sync и deployment state. При любой ошибке или отсутствии индекса остановиться, ничего автоматически не повторять и не создавать индекс вручную.

Повторный `tgcloud push`, BotFather configuration, webhook changes, Merge и production publication не выполнялись и запрещены. GitHub PR branch update не является Serverless push.
