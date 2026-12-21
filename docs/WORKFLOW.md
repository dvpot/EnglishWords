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

004B исправляет Review 7922572663: SVG runtime сверяет реальные poster bytes, проверяет persisted visibility/Telegram/page lifecycle перед activate/replay/mount, сохраняет явный Stop для той же карточки и даёт ручной Replay после возврата из reduced motion. Добавлена сохраняемая общая настройка «Разрешить анимации».

Для 004C `app/src/animated-webp.js` подключён из `main.js` через отдельные optional manifest/Review imports. Без обоих production artifacts и совпадающего SHA Review resolver fail-closed; import gate пока закрыт. SVG и WebP runtime отслеживают pending poster Blob URL как владельца: Stop, deactivation и Replay возвращают исходный `src` только если image всё ещё указывает на этот URL; stale decode не может отозвать или заменить URL нового Replay. Проверки R14 покрывают обе реализации. Запрос Review и все 21 binding SHA находятся в [пакете B11](../codex/reviews/004c-b11-animated-webp-review-request.md), там же прямые moving links на шесть вариантов.

Release gate реализован в `scripts/release-content-validation.mjs`. Vite передаёт optional Animated WebP manifest, SHA Review record и digest точных Review bytes; gate вызывает import-state validator, проверяет шесть production bytes и отклоняет partial/orphan state. Итоговая static payload validation повторяет binding Review SHA и проверку каждого output SHA. Без Review/manifest/output закрытый gate остаётся валидным. Исторически checksum-bound `scripts/content-validation.mjs` оставлен без изменений; его B14 SHA проходит прежний verifier.

Mobile-first Chromium preflight прошёл 48 сочетаний viewport×DPR×system color-scheme preference: шесть viewports, DPR 1–4, light и dark. Light/dark — эмулированное системное предпочтение; приложение не заявляет полноценную dark theme. Проверены короткий viewport и медленный stale request. Результаты и границы указаны в [отчёте 004D](../codex/reports/004d-mobile-preflight.md). Chromium не заменяет физическое устройство/Telegram WebView QA.

Полный `npm run check` включает poster Blob ownership regressions для Stop/deactivation/Replay, release-gate tests для accepted Review, corrupt bytes и orphan files, 48-case Chromium matrix и остальные регрессии. `npm run validate:release` отдельно проверяет release gate без сборки или публикации payload. Exact HEAD и CI указаны в [контрольной точке Task 004](../codex/reports/004-final-checkpoint.md). До независимого SHA-bound ACCEPT B11 import остаётся закрытым. Не считать CI разрешением на Merge, migration, Release, Deploy или Telegram publication.
