# Task 005C — SQLite preview, миграция BLOCKED

**Дата:** 2026-12-23
**Рабочая ветка:** `task/005c-sqlite-migration`
**Staging source HEAD:** `037e446b17a9988dead39440a1abc7f3d8c6f912`

## Staging preflight и deployment state

Повторный `staging:preflight` прошёл в отдельном staging worktree. `TGCLOUD_TOKEN` отсутствовал; использованы Node.js 26.15.1 и npm 11.21.3; чистота source tree, полный ожидаемый HEAD и payload совпали. Saved CLI identity соответствует staging App ID; числовой ID и credentials в отчёт не включены.

Ожидаемый release payload — 162 static files, SHA-256 `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`.

После read-only `tgcloud fetch` snapshot подтвердил revision 1 и 13 modules. `tgcloud status` подтвердил local revision 1, webhook in sync, чистый source tree и 162 static files up to date. `tgcloud diff` вывел `No changes.`

## Возможности Telegram Serverless CLI 0.3.0

Установленный `@tgcloud/cli` закреплён на версии 0.3.0. `tgcloud migrate --dry-run` поддерживается и не применяет изменения: для deployed schema CLI читает план через `GET /migrate`, а dry-run выводит результат без вызова apply. `status` и `diff` сравнивают рабочее дерево с локальным snapshot; `fetch` обновляет snapshot без изменения рабочих файлов.

В CLI нет отдельной команды для SQL query или подсчёта строк. Preview показывает существующие незадекларированные таблицы, а CLI formatter выводит `row_count` для такого объекта. В текущем preview таких объектов не было: обе целевые таблицы помечены как новые. Запросы к данным и персональные записи не читались. SDK row-count/query доступны только внутри исполняемого модуля; `tgcloud run` в этом задании запрещён и не использовался.

## Фактический preview и сверка со схемой

`tgcloud migrate --dry-run` вернул ровно две записи со статусом `good`:

- `create_table:progress_generations`: PK `user_id`, `generation` с default 0, `updated_at` и три CHECK constraints.
- `create_table:user_progress`: autoincrement PK `id`, UNIQUE `(user_id, entry_id)`, все объявленные columns и CHECK constraints.

Ни `DROP`, ни `ALTER`, ни `change_*`, ни `undocumented_*` операции в плане не было. Поэтому preview не показывает существующие application tables или данные в этих таблицах.

В `tgcloud/schema.js` также объявлен индекс `user_progress_user_generation_due_idx` по `(user_id, generation, due_at)`. Фактический ответ `/migrate` содержит только две записи `create_table`; в SQL и записях preview нет `CREATE INDEX`, `create_index` или другого подтверждения этого индекса. Табличные SQL включают PRIMARY KEY, UNIQUE и CHECK constraints, но не объявленный вторичный индекс.

## Решение

**BLOCKED — `tgcloud migrate` не запускался.** Условие владельца требует подтвердить create-only план, который включает предусмотренный вторичный индекс. CLI 0.3.0 не показал этот индекс в фактическом плане, а его создание как побочного эффекта `create_table` нельзя подтвердить по доступному preview. Применять план с этим пробелом было бы предположением.

Удалённая schema остаётся out of sync с двумя новыми таблицами. Post-migration schema sync и повторная проверка deployment не выполнялись, поскольку миграция не состоялась. Повторный push, `tgcloud run`, BotFather configuration, webhook changes, Merge и production publication не выполнялись. Пользовательские/device тесты не запускались.

Для продолжения нужен подтверждённый CLI/platform preview, который показывает создание индекса вместе с таблицами, либо отдельно согласованный способ получить такую гарантию без `tgcloud run` и без чтения пользовательских записей.
