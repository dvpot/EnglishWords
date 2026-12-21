# EnglishWords — правила для AI-агентов

## Язык

- С владельцем общаться по-русски. Авторские README, docs, задания, отчёты, Review, ADR и новые commit messages писать по-русски.
- Код, идентификаторы, API, команды, логи и машинные форматы сохранять на исходном техническом языке. Английские учебные примеры и оригинальные внешние SDK references не переводить.
- При переводе старых материалов сохранять исходный смысл, результаты, ссылки, SHA, критерии и ограничения.

## Работа в репозитории

- Перед изменениями читать README, `docs/WORKFLOW.md`, `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MIGRATION.md`, `docs/TELEGRAM_SERVERLESS.md` и активное задание.
- Источник истины — `dvpot/EnglishWords`, `main`. Реализацию вести в отдельной рабочей ветке и PR. Сверять актуальные branch, HEAD, Review и CI; не терять чужие изменения и не делать force-push.
- Тесты, скрипты и fixtures размещать вне `tgcloud/`. Runtime в `tgcloud/` использует только `sdk` и локальные `.js` modules. Не добавлять личные данные, секреты, generated release output или приватный код других проектов.
- Записывать лишь реально выполненные проверки. Команды Telegram Serverless, которые могут вызвать Bot API или коснуться реальной БД, не запускать без отдельного разрешения.

## Task 003 — завершён в локальном scope

- Task 001 и Task 002 завершены; PR #2 объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. B14 post-import Review — ACCEPT 9/9, [comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814).
- Task 003 закрыт и объединён в `main` коммитом `77701e3a230bf45bde86fdf2e4ff5a85dfae844f`; SRS v1 утверждён. Сохранять revision/generation CAS, cleanup-only retry, browser/Telegram isolation и privacy notice.
- Без отдельного разрешения запрещены `tgcloud push`, удалённая `tgcloud migrate`, `tgcloud run`, webhook changes, Release, Deploy и Telegram publication.

## Актуальная контрольная точка — Task 004

Task 004 активен в `task/004-learning-modes`, PR #4. Review 004A R1–R4 ([comment 7920826886](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7920826886)) исправлен. R14/R15 из [Review comment 7925036585](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7925036585) исправлены: poster Blob URL восстанавливаются по безопасному ownership при Stop/deactivation/Replay во время decode, а release validation проверяет Animated WebP import state, exact Review bytes и все production SHA.

SVG и Animated WebP Runtime, production wiring за закрытым gate, candidate SHA validation и mobile-first Chromium QA реализованы. Все 48 viewport/DPR/system preference комбинаций прошли; B11 fast/slow и шесть production variants остаются вне production до независимого SHA-bound ACCEPT Review.

Полный `npm run check` (184/184 unit tests и browser QA), `npm run validate:release` (150 entries, 150 static assets, 2 SVG, WebP gate closed) и итог Task 004 описаны в [финальной контрольной точке](codex/reports/004-final-checkpoint.md). Push/PR CI проверяется на exact HEAD после push. Каталог 150 ID, статические ресурсы, SRS v1 и Task 003 security guarantees не менять. Production privacy, account-switch и реальный Telegram QA остаются gates. Merge, remote migration, Release, Deploy и публикация требуют отдельного разрешения.

Подробные статусы: [ROADMAP](docs/ROADMAP.md), [WORKFLOW](docs/WORKFLOW.md), [архитектура](docs/ARCHITECTURE.md) и [Task 004](codex/tasks/004-learning-modes.md).
