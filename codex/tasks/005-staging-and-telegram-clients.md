# Спецификация Task 005 — staging и реальные Telegram-клиенты

**Статус:** Task 005B и staging activation 005C завершены; migration/schema sync подтверждены, владелец настроил Main Mini App и сообщил PASS по шести первичным smoke checks. Task 005D physical iOS/Android QA pending; см. [checklist](005d-device-qa-checklist.md). Progress/privacy/account-switch QA остаются отдельными gates 005E.

## Цель

Проверить EnglishWords на согласованной staging-конфигурации Telegram и физических клиентах после закрытия локального scope Task 004. Проверки должны подтвердить Mini App identity, lifecycle анимаций, клавиатуру и safe areas, доступность речи, изоляцию прогресса и понятность privacy disclosure. Staging acceptance не разрешает production deployment или publication.

## Условия перехода к внешним операциям

До начала владелец подтверждает в Task 005 review:

- Bot ID, bot username, Mini App/App ID, целевую Telegram organization и staging URL.
- Staging-окружение и его отличия от production; удостовериться, что проверка не пишет в production DB и не меняет production webhook.
- Выделенные тестовые Telegram accounts, ожидаемое поведение account-switch и очистки тестовых записей.
- Поддерживаемые физические устройства, OS и Telegram client versions, включая iOS и Android, а также доступность браузерной среды.
- Privacy/retention assumptions для staging данных и ответственного за удаление тестовых данных.
- Отдельное разрешение на каждое действие, которое может изменить удалённую среду: `tgcloud push`, `tgcloud migrate`, `tgcloud run`, webhook changes. Разрешение на одно действие не подразумевает остальные.
- План отката для runtime/static files, конфигурации и schema, если отдельная migration будет разрешена.

Без подтверждённых Bot/App identity и изолированной staging среды запрещены внешние операции. Локальная подготовка не блокируется.

## Scope

### 005A. Локальная подготовка и план preflight — закрыт

- Проверить актуальные официальные документы Telegram Serverless, SDK/CLI, поддерживаемые версии и семантику команд; указать ссылки, даты и подтверждённые ограничения. Не выполнять команды с удалённым доступом.
- Проверить локальные конфигурации, release payload, migration files, тесты, секреты и отсутствие production identifiers по умолчанию. Подготовить безопасный шаблон staging без credentials, план rollback и матрицу QA с ожидаемыми результатами.
- Подготовить пошаговую инструкцию владельцу по созданию/выбору изолированного staging Bot/App, минимальные недостающие параметры и отдельные запросы разрешений. Не запрашивать токены в чате или Git.
- Подготовлены staging/rollback/Device QA, текущие Telegram Serverless/SDK/CLI docs и инструкция владельцу; `npm run check`, `npm run validate:release`, `npm run build:release` прошли. PR #5 merged в `main`.

Подробные staging настройки, rollback и Device QA находятся в [инструкции](../../docs/STAGING_AND_DEVICE_QA.md).

### 005B. Локальный staging identity preflight

- Добавить offline `npm run staging:preflight`: при наличии `TGCLOUD_TOKEN` немедленно завершиться до чтения credentials или запуска subprocess; CLI `.tgcloud/credentials` — regular owner-only file текущего пользователя в корне worktree, без symlink/hardlink и под Git ignore; сохранённый CLI token имеет ожидаемый App ID. Secret не печатать и не передавать дочерним процессам.
- Сверить Node.js с `.nvmrc`, npm с `packageManager`, `engines.node`, чистое source tree и полный ожидаемый reviewed Git HEAD в независимо выбранном staging worktree. Не закреплять preflight за временным feature branch.
- Запустить existing static payload validator на `dist`, сравнить SHA-256 с владельцем/сборкой указанным ожидаемым digest и проверить полный file set.
- Добавить регрессионные тесты на синтетических repo/CLI credentials/payload: success path и неверный App ID, заданный `TGCLOUD_TOKEN`, не изолированный state, dirty source, неподдерживаемые версии, HEAD/payload mismatch и лишний static файл.
- Дать короткую owner-инструкцию по отдельному staging Bot/App и списку необходимых параметров. В 005B не создавать Bot/App и не получать token. Не выполнять `tgcloud login/fetch/push/migrate/run`, BotFather configuration или remote staging checks.
- Выполнить `npm run check`, `npm run validate:release` и `npm run build:release`, зафиксировать environment limitations, base/source HEAD и payload digest в отчёте. GitHub push и PR разрешены; Merge и Telegram/Deploy действия нет.

### 005C. Staging activation — завершено

Первый staging push и двухэтапная SQLite migration завершены; revision/schema sync подтверждены в санитизированных отчётах 005C. Владелец настроил Main Mini App и сообщил PASS по шести первичным проверкам в [PR #11 comment 7994927097](https://github.com/dvpot/EnglishWords/pull/11#issuecomment-7994927097): запуск в Telegram, главный экран, изображения, учебные режимы, навигация и повторное открытие. Это owner-reported smoke evidence, не physical device QA; OS/client versions, account isolation и наличие/отсутствие DB writes не подтверждены. App ID/URL и credentials в отчёт не включать.

### 005D. Physical iOS/Android QA — checklist подготовлен

- Сначала использовать точный зелёный CI и текущие Playwright/unit/release checks; повторно тестировать browser cases вручную не нужно. Покрытие и команды описаны в [005D checklist](005d-device-qa-checklist.md).
- Владелец проводит проверки на согласованных физических iPhone и Android: Telegram WebView, portrait/landscape и короткий viewport, notch/status/navigation/home areas, Telegram back/close, background/resume.
- Проверить EN→RU, RU→EN, quiz reveal/privacy, summary refresh, ручное `en-US` listening и штатную ошибку, SVG/WebP poster/Start/frame/one-shot/Stop/Replay, global toggle и reduced-motion/lifecycle без autoplay.
- Клавиатуру отметить `N/A`: текущий UI не содержит text fields; проверить, что controls не вызывают её неожиданно.
- SRS write разрешён только после согласованного test account, retention и cleanup. Account-switch и CAS acceptance оставить для 005E с двумя выделенными аккаунтами.
- Записать PASS/FAIL/N/A/BLOCKED отдельно для iOS и Android с OS/Telegram versions и tested commit; не включать Telegram identity, записи прогресса или непроверенные screenshots.

### 005E. Progress, privacy и account-switch

- Использовать только выделенные тестовые accounts. Не записывать Telegram ID, init data, access tokens или пользовательские записи в Git, CI artifacts, screenshots либо отчёты.
- Проверить revision/generation CAS, повторную отправку rating, cleanup-only retry, account-switch marker и отсутствие browser-only fallback при доступной, но ошибочной Telegram API.
- Проверить privacy notice, реальные retention последствия и процедуру удаления staging test data до теста destructive actions.
- После каждого прогона удалить или оставить тестовые записи согласно заранее утверждённому staging retention plan.

### 005F. Итоговая приёмка staging

## Gates и порядок

1. **Activation gate:** 005A разрешён владельцем. Для 005B–005F отдельно подтвердить identity, devices, accounts, staging isolation, retention, rollback и необходимые разрешения.
2. **Static preflight gate:** точный source HEAD, PR CI, `npm run check`, `npm run validate:release` и локальный `npm run build:release` зелёные; payload SHA сохранены в отчёте.
3. **Remote code gate:** только после отдельного разрешения выполнить staging `tgcloud push`; затем подтвердить deployed commit и static payload. Это не production deploy.
4. **Schema gate:** если staging schema требует миграцию, сначала представить миграционный diff и rollback. Remote `tgcloud migrate` выполняется только по отдельному разрешению. Если migration не нужна, зафиксировать это без команды.
5. **Telegram QA gate:** `tgcloud run`, webhook changes и любые Bot API calls выполняются только после отдельных разрешений и на подтверждённых staging accounts. Пройти физическую матрицу и проверить DB isolation.
6. **Review/closure gate:** сохранить проверяемые результаты, точные device/Telegram versions, payload SHA, known gaps и cleanup outcome. Независимый Review принимает Task 005 отдельно.

## Критерии приёмки

- Target identity подтверждена владельцем и совпадает с staging configuration.
- На целевых iOS/Android Telegram clients нет критичных нарушений safe-area, keyboard, reveal privacy или управления учебными режимами.
- Анимации корректно стартуют и останавливаются; скрытый/inactive WebView не запускает движение, возвращение требует ручного Replay.
- Progress CAS и account-switch проходят на отдельных тестовых accounts; browser и Telegram stores не смешиваются.
- Privacy disclosure и staging data cleanup подтверждены; отчёт не содержит личных данных и секретов.
- Все операции, migrations и конфигурационные изменения перечислены с точными разрешениями, CI, SHA и rollback result.

Приёмка Task 005 не означает production privacy sign-off, production Release/Deploy или Telegram publication. Эти действия требуют отдельного задания и разрешений.

## Вне scope

- Production `tgcloud push`, remote migration или запуск на production DB.
- Изменение production webhook, Release, Deploy и Telegram publication.
- Изменение schema/API/SRS, курса на 150 IDs или принятого B11 media без отдельного задания.
- Сбор пользовательской аналитики, retention telemetry или личных данных.

## Контрольная точка 005B — локальная подготовка

Подготовить минимальный owner checklist для отдельного staging bot/app и локальный fail-closed preflight без сети: при наличии TGCLOUD_TOKEN немедленно остановиться, проверить изолированный checkout/CLI state, expected App ID, закреплённые Node/npm, reviewed source HEAD и release digest. Принимать любой branch только при точном expected HEAD. Не читать или выводить секреты; не создавать credentials. Проверить поведение CLI precedence и JSON credential format по закреплённым исходникам CLI 0.3.0. Тестировать только синтетические fixtures. Не считать локальный guard подтверждением remote identity. Разделить параметры, доступные до первого push, и URL, который появится после него. Документировать запуск после merge из отдельного worktree на принятом commit без временной feature branch. Два тестовых аккаунта обязательны для account-switch acceptance; отсутствие означает BLOCKED. Подготовить короткую инструкцию владельцу и отдельный запрос разрешения на login/fetch после подтверждения identity. Никаких BotFather действий, login/fetch/push/migrate/run, webhook, Bot API, Deploy или публикации. Полный check, release validation/build, PR и независимый Review.

## Актуальная контрольная точка — подготовка staging identity

Локальный 005B принят (PR #6 comment 7950547160, exact HEAD `f94bc8cf156771c0fdbe4f33fb1e010e2b67c704`) и объединён в main коммитом `037e446b17a9988dead39440a1abc7f3d8c6f912`. Владелец разрешил подготовку реального staging Bot/App, но не удалённые операции. Рабочая ветка `task/005b-staging-setup`. Следующий шаг: владелец подтверждает наличие отдельного staging bot/app либо отдельно разрешает его создание; фиксирует identity приватно, без токенов в чате/Git. Codex может подготовить локальный worktree на принятом merge commit, закреплённые Node/npm, npm ci, check и release build, без credentials и без Telegram CLI. Полный identity preflight остаётся BLOCKED до отдельного разрешения login и появления credentials. Два тестовых аккаунта обязательны, отсутствие второго означает BLOCKED. Login/fetch/push/migrate/run, BotFather configuration, webhook, Deploy и publication не разрешены. Эта контрольная точка заменяет предыдущие статусы.

## Визуальная проверка BotFather — 22.12.2026

Владелец выбрал существующий bot. По предоставленным скриншотам Serverless включён, CLI Access доступен, активных handlers, endpoints, tasks, library files и deployed Mini App files нет; webhook In sync, schema — пустой шаблон, database In sync. Это визуальная проверка, не подтверждение отсутствия исторических данных, production use или удалённой identity. Локальный staging worktree подготовлен на merge commit `037e446b17a9988dead39440a1abc7f3d8c6f912`; проверки и SHA payload приведены в [отчёте](../reports/005b-staging-worktree.md). Реальные идентификаторы и credentials не сохранены. Перед login/fetch приватно сверить App ID и подтвердить staging isolation; каждое удалённое действие требует отдельного разрешения.

## Актуальная контрольная точка — 005B подключение staging

PR #7 принят и объединён в main коммитом `b8bd89eebfbd37488818f30b7ab2f2c5e611589a`. Владелец подтвердил отсутствие действующих пользователей у выбранного staging bot. Ветка `task/005b-staging-connect`; source worktree остаётся на `037e446b17a9988dead39440a1abc7f3d8c6f912`. После приватной сверки App ID локальный preflight прошёл, fetch/status/diff показали revision 0, пустые remote modules/schema/schedules/Mini App Files и webhook in sync. Локально к будущему push подготовлены 13 modules и 162 static files; план migration — в [санитизированном отчёте](../reports/005b-staging-connect.md). Credentials и App ID в Git не сохраняются. SQLite rows не проверялись. Push, migrate, run, Deploy, webhook changes, BotFather configuration, Merge и публикация запрещены.

## Актуальная контрольная точка — 005C первый staging push

005B принят (PR #8 comment 7963705178) и объединён в main коммитом `66edfafa9f568de70e7d58215806c89c27685f01`. Для 005C повторный preflight прошёл на source HEAD `037e446b17a9988dead39440a1abc7f3d8c6f912`; один обычный push без force завершён успешно. Post-push fetch/status/diff подтверждают revision 1, 13 modules, 162 static files up to date и чистый diff. CLI сообщил о двух новых schema tables; migration не выполнялась. Санитизированный отчёт и следующий план — в [005c-first-staging-push.md](../reports/005c-first-staging-push.md). Mini App URL передан владельцу отдельно и не включён в Git. Migrate, run, BotFather configuration, webhook changes, Deploy, Merge и production publication запрещены.

## Первоначальная контрольная точка — 005C SQLite migration (заменена)

До двухэтапного решения владельца первоначальный preview не показывал index DDL, и migration была BLOCKED. Эта историческая блокировка заменена разрешением в следующем подразделе и итогом ниже.

## 005C — согласованная двухэтапная миграция (23.12.2026)

Владелец заменил прежний gate подтверждения индекса до apply на двухэтапную проверку. Сначала подтвердить поддерживаемый metadata-only способ через CLI/SDK без изменения deployed modules. Разрешён tgcloud run исключительно для read-only SQLite schema/index metadata, без пользовательских строк, иных действий или произвольного выполнения. До apply проверить фактическую schema metadata, разрешить неопределённость по существующим данным, повторить staging preflight/fetch/status/diff и dry-run; identity, revision 1, 13 modules, 162 files, clean diff; только две create_table операции с утверждёнными PK/UNIQUE/12 CHECK, без иных операций. Если любой gate не выполнен, остановиться. Применить один раз только две create_table операции. Затем проверить физические таблицы и индекс user_progress_user_generation_due_idx (user_id,generation,due_at) через metadata-only route, schema sync и deployment. При отсутствии индекса остановиться, предложить решение, не создавать индекс вручную. При ошибке не повторять автоматически. Повторный push, BotFather configuration, webhook changes, production publication и Merge Codex запрещены. Продолжить существующий PR #10, отчёт с санитизированными доказательствами. Эта запись заменяет прежний запрет run только в указанном узком объёме.

## Результат двухэтапной migration 005C

Повторный preflight прошёл на pinned Node.js 26.15.1/npm 11.21.3; подтверждены staging identity, source HEAD и release payload. Fetch/status/diff подтвердили revision 1, 13 modules, 162 static files up to date, clean diff и webhook in sync. До migration metadata-only pre-check показал пустую SQLite application schema. Dry-run содержал ровно две ожидаемые `create_table` операции с PK/UNIQUE и 12 CHECK; они применены одним batch один раз. После apply metadata подтвердила обе таблицы и индекс `user_progress_user_generation_due_idx` по `(user_id, generation, due_at)`; post-migration dry-run вернул `No schema changes`, deployment state остался clean. Полный результат — в [санитизированном отчёте](../reports/005c-sqlite-migration.md). Повторный `tgcloud push`, BotFather configuration, webhook changes, Merge и production publication не выполнялись.

## Актуальная контрольная точка — 005C Main Mini App

005C staging activation завершена: migration/schema sync подтверждены, владелец настроил Main Mini App и сообщил PASS по шести первичным smoke checks ([comment 7994927097](https://github.com/dvpot/EnglishWords/pull/11#issuecomment-7994927097)). Проверка owner-reported; device/OS versions, account isolation и наличие/отсутствие DB writes не установлены. PR #11 ожидает окончательный Review; перед Merge нужны owner approval и зелёный CI exact HEAD. Task 005D physical iOS/Android QA pending; см. [checklist](005d-device-qa-checklist.md). App ID, credentials и actual hosting URL в Git не сохранять. `tgcloud push/migrate/run`, webhook changes, самостоятельная BotFather configuration Codex, Merge и production publication запрещены.
