# Task 005B — staging identity и read-only preflight

**Дата:** 2026-12-23

## Локальная среда

- Staging worktree: `/home/dvpot/projects/github/EnglishWords-staging-037e446`, detached HEAD `037e446b17a9988dead39440a1abc7f3d8c6f912`.
- Node.js 26.15.1, npm 11.21.3; `TGCLOUD_TOKEN` отсутствует.
- В `.tgcloud/` credentials file уже существовал до этой сессии. Он regular file владельца текущего пользователя, mode `0600`, одна hard link; `.tgcloud/` и credentials исключены из Git. Интерактивный `tgcloud login` в этой работе не запускался.
- Владелец приватно подтвердил expected App ID. Значение App ID и token в отчёт не включены.
- `npm run staging:preflight` — PASS: toolchain, worktree root, source HEAD, clean source tree, изоляция CLI state, expected App ID и release payload совпали. Payload: 162 файла, SHA-256 `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`.

## Read-only состояние Serverless

`tgcloud fetch`, `tgcloud status` и `tgcloud diff` выполнены только после PASS preflight. Они завершились успешно и не изменяли удалённое состояние.

| Область | Результат snapshot/status |
| --- | --- |
| Revision | `0`; fetch получил `0 modules` |
| Handlers | В remote snapshot отсутствуют; локально один новый `tgcloud/handlers/message.js` |
| Endpoints | В remote snapshot отсутствуют; локально четыре новые endpoint modules |
| Tasks/schedules | Fetched schedule snapshot пуст, задач нет |
| Library | В remote snapshot отсутствуют; локально семь новых `tgcloud/lib/*.js` modules |
| Schema | Remote schema module отсутствует; локальный `tgcloud/schema.js` показывается как новый |
| Mini App Files | В remote snapshot отсутствуют; все 162 локальных `dist/` files показываются как not yet deployed |
| Webhook | `in sync`; webhook changes не выполнялись |

`tgcloud diff` показал 13 локальных module additions и не показал remote-only modules. Токены, App ID и сырые CLI diff в отчёт не копировались. Fetch не читает SQLite records; отсутствие действующих пользователей не доказывает отсутствие исторических данных.

## План первого push и SQLite migration

Операции ниже не выполнялись.

1. После отдельного разрешения владельца повторно проверить точный source HEAD и payload digest в этом worktree. Первый `tgcloud push` добавит 13 modules: один handler, четыре endpoints, семь library modules и schema declaration; также загрузит 162 static files из `dist/`. Snapshot revision сейчас `0`, remote-only modules не обнаружены, поэтому по текущему diff удалений не ожидается. Webhook уже in sync. `push` сам по себе не применяет SQLite schema migration.
2. `tgcloud migrate` требует отдельного разрешения. Remote schema snapshot пустой; локальная schema описывает только создание таблиц:
   - `progress_generations`: `user_id INTEGER PRIMARY KEY`, `generation INTEGER NOT NULL DEFAULT 0`, `updated_at INTEGER NOT NULL`; checks: `user_id > 0` и в safe-integer диапазоне, `generation` от 0 до safe-integer, `updated_at >= 0`.
   - `user_progress`: `id INTEGER PRIMARY KEY AUTOINCREMENT`; `user_id INTEGER NOT NULL`, `entry_id TEXT NOT NULL`, `generation INTEGER NOT NULL`, `correct_streak INTEGER NOT NULL`, `review_count INTEGER NOT NULL`, `again_count INTEGER NOT NULL`, `last_result TEXT NULL`, `last_reviewed_at INTEGER NOT NULL`, `due_at INTEGER NOT NULL`, `revision INTEGER NOT NULL`, `created_at INTEGER NOT NULL`, `updated_at INTEGER NOT NULL`. Ограничения: unique `(user_id, entry_id)`, index `(user_id, generation, due_at)`, плюс checks для положительного safe `user_id`, длины `entry_id` 1–80, safe `generation`, streak 0–5, `review_count >= 1`, `0 <= again_count <= review_count`, `last_result IS NULL OR IN ('remembered', 'again')`, timestamps `>= 0` и `revision` от 1 до safe-integer limit `9007199254740991`. Foreign keys не объявлены.

   Перед отдельно разрешённой миграцией сравнить фактический CLI schema diff с этим create-only планом; остановиться при `DROP`, `ALTER` или любом другом неожиданном изменении. В этом task миграция не запускалась.
3. До будущей миграции отдельно подтвердить состояние возможных исторических DB records: fetch/status/diff его не проверяют. Не запускать handlers и account-switch QA до подтверждения двух выделенных test accounts.

В рамках работы не выполнялись `tgcloud push`, `migrate` или `run`, webhook changes, BotFather configuration, Deploy, Merge или публикация.
