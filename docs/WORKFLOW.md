# Порядок работы

## Ответственность и язык

Владелец утверждает продуктовые решения и разрешает внешние действия. Codex реализует активное задание, проверяет локальное дерево и обновляет PR. ChatGPT выполняет независимый Review. Изменения разрабатывать в рабочей ветке, сверяя её с `main`.

Общение, авторская документация, задания, отчёты и новые commit messages — на русском. Код, API, идентификаторы, команды, логи, английские примеры, сторонние оригинальные справочники и лицензии остаются на исходном техническом языке.

## Цикл задания

1. Прочитать AGENTS.md, README, ROADMAP, архитектуру, миграцию, Telegram Serverless и активное задание.
2. Проверить актуальные GitHub branch/PR HEAD, комментарии Review и CI. Не продолжать работу по устаревшим контрольным точкам.
3. Для функциональности сначала написать тесты, увидеть ожидаемое падение, затем реализовать минимальное решение и повторить проверки.
4. Перед коммитом просмотреть diff, сохранить утверждённые данные и описать точные результаты проверок.
5. После локальных проверок отправить рабочую ветку и представить PR независимому Review. Merge выполняется только после Review и отдельного разрешения.

## Проверки Task 003

`npm run check` запускает полный набор тестов, контентные проверки, Serverless module validator, сборочные проверки и browser QA. Tests и вспомогательные скрипты размещаются вне `tgcloud/`; deployable modules используют только Telegram `sdk` и локальные JavaScript imports.

`npm run build:release` — локальная payload-сборка и проверка, не публикация. `tgcloud push` зеркалирует runtime modules и static output; `tgcloud migrate` отдельно меняет схему реальной БД; `tgcloud run` исполняет код с реальной платформенной БД и может вызвать Bot API. Не запускать эти и другие внешние команды без отдельного разрешения владельца.

Перед разрешённым внешним QA сверить Bot/App ID, целевую identity, runtime modules, `dist/`, pending migration и план отката. Не хранить credentials или пользовательские записи в Git. Не считать зелёный CI разрешением на Merge, Release, Deploy или Telegram publication.

## Исторический статус Task 003

Task 001 и Task 002 завершены. PR #2 merged; 150/150 статических ресурсов приняты, B14 post-import Review — ACCEPT 9/9. Task 003 закрыт в локальном scope и объединён в main коммитом `77701e3a230bf45bde86fdf2e4ff5a85dfae844f`; SRS v1 утверждён. Production privacy, account-switch и remote QA остаются отдельными gates.

## Текущий статус Task 004

Task 004 активен в `task/004-learning-modes`, PR #4. 004A Review CHANGES REQUIRED R1–R4 (comment 7920826886) исправлен: полный ответ раскрывается после выбора, summary защищена от stale response и обновляется после удаления, аудирование ограничено локальным en-US voice с async error/lifecycle handling, а реальные 150 карточек проверяются на 3,359 same-POS pairs и fallback.

004B добавляет SHA allowlist/runtime для `ew-0040` и `ew-0133`: poster-first, 400 ms после decode, Stop/Replay, reduced motion, visibility/deactivate, отмена stale request и fail-closed SVG parser. 004C schema/validator/importer подготовлены отдельно от static schema; Animated WebP fast/slow остаются кандидатами вне production и требуют ещё одного SHA-bound Review. Не запускать import до него.

Следующий checkpoint: полный локальный `npm run check`, `npm run validate:release`, Push/PR CI на exact HEAD, работающий SVG Runtime и moving previews. После Review продолжить Animated WebP runtime и mobile-first 004D. Не считать CI разрешением на Merge, migration, Release, Deploy или Telegram publication.
