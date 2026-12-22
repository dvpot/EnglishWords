# Task 005C — первое staging-развёртывание

**Зафиксировано:** 2026-12-23 03:06, Asia/Singapore (UTC+08:00)

## До push

- Отдельный staging worktree: `/home/dvpot/projects/github/EnglishWords-staging-037e446`, detached HEAD `037e446b17a9988dead39440a1abc7f3d8c6f912`.
- Node.js 26.15.1, npm 11.21.3; `TGCLOUD_TOKEN` отсутствовал.
- Повторный `npm run staging:preflight` — PASS: owner-confirmed expected App ID matched, credentials state isolated, source tree clean, exact HEAD и release payload совпали. Значение App ID и token здесь не сохраняются.
- Payload — 162 files, SHA-256 `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`.
- Повторные fetch/status/diff подтвердили remote revision `0`, `0` deployed modules, пустой schedule snapshot, `Webhook: in sync`, отсутствие remote schema declaration и Mini App Files. Локально ожидали добавления 13 modules и 162 static files; remote-only modules и удаления отсутствовали.

## Push и post-check

Выполнен ровно один обычный `tgcloud push`, без `--force`; команда завершилась успешно. CLI подтвердил 14 deployment changes: 13 modules и static payload из 162 files (2.3 MB). URL Mini App получен и сообщён владельцу отдельно; он не включён в этот санитизированный отчёт или Git.

После push выполнены `tgcloud fetch`, `tgcloud status` и `tgcloud diff`:

- Fetch: `13 modules`, remote revision `1`.
- Status: local revision `1`, working directory clean, webhook in sync, static payload `162 files` up to date.
- Diff: `No changes.`
- Schedule snapshot остаётся пустым.

Push сообщил, что schema остаётся out of sync с двумя create operations: новые таблицы `progress_generations` и `user_progress`. Команда не применяла migration; `tgcloud migrate` не запускался.

## Следующий этап — SQLite migration

1. Получить отдельное разрешение на `tgcloud migrate`.
2. Перед применением сверить CLI schema preview с ожидаемым create-only планом из [отчёта 005B](005b-staging-connect.md): создать `progress_generations` и `user_progress` с описанными там columns, primary/unique keys, индексом и CHECK constraints. Остановиться при любом `DROP`, `ALTER` или иной неожиданной операции.
3. Применить migration только после подтверждения create-only preview и отдельного разрешения. После этого отдельно согласовать дальнейшие read-only проверки; `tgcloud run` и пользовательский/device QA требуют своих разрешений и двух test accounts.

SQLite rows не проверялись. Подтверждение владельца об отсутствии действующих пользователей не исключает исторические данные. Migrate, run, BotFather configuration, webhook changes, Deploy, Merge и production publication в этом task не выполнялись.
