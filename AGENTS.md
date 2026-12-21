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

Task 004 активен в `task/004-learning-modes`, PR #4. Review 004A R1–R4 ([comment 7920826886](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7920826886)) исправлен. 004B реализует SVG Runtime для approved clock/three с SHA allowlist, poster-first 400 ms delay, Stop/Replay, reduced motion, lifecycle/no-autoresume и fail-closed parsing. Сохраняются утверждённые SVG/poster SHA и timing.

004C schema/validator/importer подготовлены отдельно от static validator. B11 Animated WebP fast/slow и все шесть вариантов остаются вне production до отдельного SHA-bound ACCEPT Review. Следующий этап после checkpoint 004B — 004C runtime и mobile-first QA 004D.

До checkpoint выполнить полный `npm run check`, `npm run validate:release`, проверку Push/PR CI exact HEAD и сохранить результаты в документации/PR #4. Каталог 150 ID, статические ресурсы, SRS v1 и Task 003 security guarantees не менять. Production privacy, account-switch и реальный Telegram QA остаются gates. Merge, remote migration, Release, Deploy и публикация требуют отдельного разрешения.

Подробные статусы: [ROADMAP](docs/ROADMAP.md), [WORKFLOW](docs/WORKFLOW.md), [архитектура](docs/ARCHITECTURE.md) и [Task 004](codex/tasks/004-learning-modes.md).
