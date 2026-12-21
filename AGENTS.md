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

## Историческая контрольная точка — Task 003

- Task 001 и Task 002 завершены; PR #2 объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Статика содержит 150/150 утверждённых карточек, IPA и WebP. B14 post-import Review — ACCEPT 9/9, [comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814).
- Task 003 активен в `task/003-telegram-progress`, SRS v1 утверждён. Реализацию и обязательные замечания по revision/generation вести по [заданию](codex/tasks/003-telegram-progress.md).
- PR #3 получил Review CHANGES REQUIRED, R1–R3 ([comment 7893604264](https://github.com/dvpot/EnglishWords/pull/3#issuecomment-7893604264)); исправления и regressions ведутся на исходной ветке для повторного Review. Учесть deletion replay/cleanup, браузерное локальное хранение и раскрытие retention.
- Локальная разработка Task 003 разрешена. Без отдельного разрешения запрещены `tgcloud push`, удалённая `tgcloud migrate`, `tgcloud run`, webhook changes, Release, Deploy и Telegram publication.
- Task 003 не включает motion. SVG `ew-0040`/`ew-0133` runtime и B11 Animated WebP `fast/slow` остаются отдельными animation gates.

Подробные статусы: [ROADMAP](docs/ROADMAP.md), [WORKFLOW](docs/WORKFLOW.md) и [архитектура](docs/ARCHITECTURE.md).


## Актуальная контрольная точка — Task 004

Task 003 закрыт в локальном scope, PR #3 merged (`77701e3a230bf45bde86fdf2e4ff5a85dfae844f`). Task 004 активирован владельцем в `task/004-learning-modes`. Подэтап 004A реализует учебные режимы поверх SRS v1 без изменения API/схемы и без изменения каталога/150 утверждённых ресурсов. Первая контрольная точка — Review 004A и технический план B/C: `codex/reports/004a-learning-modes-checkpoint.md`, `codex/tasks/004b-004c-animation-plan.md`. После локальных изменений обязательны полный `npm run check`, release validation и CI для точного HEAD. Animated WebP импортировать только после SHA-bound Review; SVG/Animated WebP runtime не должен показывать ответ до раскрытия. Production privacy, account-switch и remote QA остаются gates; `tgcloud push`, remote migration, `tgcloud run`, webhook changes, Release, Deploy и Telegram publication требуют отдельного разрешения.
