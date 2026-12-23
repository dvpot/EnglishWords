# Staging и Telegram Device QA

**Статус:** 005A закрыт PR #5; подготовлен локальный 005B. Bot/App identity, staging URL, test accounts и target devices пока не подтверждены. Этот документ содержит план будущих действий и сам по себе их не разрешает.

## Краткая инструкция владельцу

Эти шаги — входные данные будущего staging gate. В рамках 005B ни BotFather, ни Telegram CLI не использовались.

1. Владелец создаёт отдельного staging bot через `@BotFather` (`/newbot`) или выделяет существующий bot, который не обслуживает production. Записывает Bot ID и username вне репозитория.
2. Для этого bot включает Serverless и создаёт/выбирает отдельный app. Приватно фиксирует Serverless App ID. CLI access token отличается от Bot API token; его не отправляет в чат, issue, аргумент команды или Git.
3. До device QA владелец назначает два обязательных staging test accounts, iOS/Android модели и версии клиентов, retention и ответственного за очистку. Main Mini App URL фиксирует только после отдельно разрешённого staging push.
4. Для локального preflight владелец передаёт несекретные expected App ID, полный reviewed source HEAD и release payload SHA-256; staging CLI credentials находятся только в отдельном staging worktree. Ни один токен не вводится в команду preflight.

| Параметр владельца | Для чего нужен |
| --- | --- |
| Serverless App ID | Сверить saved CLI identity и задать `--expected-app-id` |
| Bot ID и username | Подтвердить отдельную staging Bot identity и deep link |
| Source HEAD и release payload SHA-256 | Зафиксировать точный код и `dist` для будущего staging gate |
| Main Mini App URL | Проверить host после отдельно разрешённого первого staging push |
| Два test accounts, устройства/OS/Telegram versions | Планировать account-switch и физический Device QA |
| Retention, cleanup owner и срок | Разрешить только тестовые записи и определить их дальнейшую судьбу |

App ID не является CLI secret, но реальные ID, usernames, URLs, accounts и test records в код и отчёт не добавлять. Preflight запускается так, когда все входные данные есть:

```bash
unset TGCLOUD_TOKEN
STAGING_APP_ID=''
SOURCE_HEAD=''
PAYLOAD_SHA256=''
npm run staging:preflight -- --expected-app-id "$STAGING_APP_ID" --expected-head "$SOURCE_HEAD" --expected-payload-sha256 "$PAYLOAD_SHA256"
```

Перед запуском выполните `unset TGCLOUD_TOKEN`. При наличии переменной (в том числе пустой) preflight немедленно завершится до чтения credentials, запуска subprocess и разбора CLI arguments. Команда сверяет pinned Node/npm, чистый source tree и полный expected HEAD; имени ветки не требует. Она проверяет direct `.tgcloud/credentials` в корне текущего worktree: regular file текущего пользователя (если ОС предоставляет UID), ровно одна hard link, owner-only mode и Git ignore. Затем разбирает `{ "token": "app<id>:<secret>" }`, сверяет App ID без вывода token и валидирует полный `dist/` payload/SHA-256. Ошибки malformed credentials и аргументов sanitised. Команда не запускает `tgcloud` и не обращается к Telegram. Preflight подтверждает лишь локальное состояние и ожидаемый App ID; он сам не доказывает, что выбранная удалённая Bot/App identity — staging.

После принятия и merge создайте отдельный worktree на точном принятом commit (или используйте иным образом отдельно выделенный checkout). Например: `git worktree add ../EnglishWords-staging <reviewed-commit-sha>`. Выполните в нём `npm ci` и release gates; после отдельного разрешения на `tgcloud login` сохраните только staging credentials именно в этом worktree. Затем задайте `STAGING_APP_ID`, `SOURCE_HEAD` этого принятого commit и `PAYLOAD_SHA256` последней release сборки и выполните команду выше. Рабочая ветка может быть `main` или отдельной staging branch: preflight принимает её по совпадению полного source HEAD.

## Конфигурация staging

Текущий [`tgcloud.jsonc`](../tgcloud.jsonc) задаёт `static.source: "dist"` и заголовок `Referrer-Policy: no-referrer`. `npm run build:release` локально создаёт и проверяет именно этот каталог. Конфигурация не содержит Bot ID или переключателя окружений: целевой Serverless app определяется CLI access token, сохранённым локально в `.tgcloud/credentials` или переданным через `TGCLOUD_TOKEN`. Поэтому конфигурационный файл можно использовать для staging без подстановки ID, если сам токен и CLI state изолированы.

Staging должен быть отдельным Telegram bot, привязанным к отдельному Telegram Serverless app. У каждого bot отдельная Serverless SQLite database. Не подключать staging checkout к production bot, production токену или production тестовым записям. Для staging использовать отдельный Git worktree/checkout, в котором нет перенесённого `.tgcloud/` состояния. `.tgcloud/` остаётся локальной директорией, исключённой Git.

| Параметр | Статус на этапе 005B |
| --- | --- |
| Среда | `staging`, отдельный bot/app |
| Bot ID / username | Владелец заполнит после выбора staging bot; не публиковать в QA артефактах |
| Serverless App ID | Владелец сверит приватно с `app<id>` в CLI access token |
| Main Mini App URL | Точный URL, который CLI сообщит после отдельно разрешённого первого push |
| CLI state | Новый `.tgcloud/` только в выделенном staging worktree |
| Static payload | `dist/`, созданный последним успешным `npm run build:release` |
| Database | Только отдельная база staging bot; schema Task 003 не меняется в 005B |
| Тестовые аккаунты, устройства, retention | Владелец должен подтвердить до 005C–005F |

Не добавлять отдельный `tgcloud.staging.jsonc`: официальный CLI читает корневой `tgcloud.jsonc`, а переменной среды для выбора нескольких профилей конфигурации в актуальной схеме нет. Отделение достигается выбором отдельной bot identity в изолированном `.tgcloud/` state. Не хранить ни Bot API token, ни CLI access token в Git, отчётах, CI logs, screenshots или командной строке.

## Подготовка владельца Bot/Mini App

Следующие действия относятся к будущему staging gate и не выполнялись в 005A или 005B.

1. В `@BotFather` создать отдельный тестовый bot командой `/newbot` или выбрать выделенный staging bot, который не обслуживает production. Зафиксировать Bot ID, username и владельца доступа вне репозитория.
2. Открыть этого bot в BotFather → **Serverless** и включить Serverless. В **CLI Access** получить именно CLI access token; он отличается от Bot API token. Не отправлять токен в чат или issue.
3. Создать новый worktree на принятом commit (после merge — на принятом `main` SHA). Убедиться, что в нём нет `.tgcloud/`, затем выполнить `npm ci` и локальные release gates. Имя branch не важно; ожидаемый полный source HEAD должен совпадать с commit worktree. Не брать production credentials из другого checkout.
4. После отдельного разрешения владельца выполнить интерактивный `npx tgcloud login` только из staging worktree и ввести CLI access token локально. CLI проверяет и сохраняет токен в `.tgcloud/credentials`. Сверить `app<id>` с ожидаемым staging App ID, не публикуя secret.
5. Проверить локальный snapshot командами `npx tgcloud status` и `npx tgcloud diff`. Они сравнивают файлы с последним сохранённым CLI snapshot, а не с гарантированно актуальным состоянием облака. Только после отдельного разрешения на read-only preflight выполнить `npx tgcloud fetch`; он обновляет snapshot и не меняет рабочие файлы. Остановиться при неожиданном удалённом модуле, schema или schedule; не использовать `--force`.
6. Первый staging `npx tgcloud push` выполнять только по отдельному разрешению. Перед ним повторить checks/build и сверить, что CLI token указывает на staging App ID. Полный push атомарно отправляет runtime и объявленный static каталог, а набор модулей приводит к локальному дереву: удалённые модули, отсутствующие локально, будут удалены. Push не применяет SQLite schema migration и сам не запускает сборку.
7. Сохранить напечатанный `https://app<app_id>.tgcloud.ai/` как Main Mini App URL. В BotFather выбрать staging bot → **Bot Settings → Configure Mini App → Enable Mini App**, вставить ровно этот URL и включить Main Mini App. Не настраивать production bot или production URL. Для проверки `/start` использовать `https://t.me/<staging_bot_username>?startapp`.
8. Если нужен отдельный chat menu button, настраивать его отдельно для staging bot через BotFather `/setmenubutton` или **Bot Settings → Menu Button**. Это необязательно для Main Mini App и не должно указывать на production URL.

Каждый следующий шаг, который проверяет или меняет удалённую систему, требует отдельного разрешения. Разрешение на staging push не включает migration, `tgcloud run`, webhook synchronization, настройку BotFather, запуск тестов на аккаунтах, удаление данных или production actions.

## Порядок запуска и rollback

1. Проверить текущий branch/commit, code review и CI; в отдельном staging worktree убедиться, что выбран ожидаемый commit.
2. Запустить `npm ci`, `npm run check`, `npm run validate:release` и `npm run build:release` на Node.js 26.15.1 и npm 11.21.3. Сохранить полный build SHA и список payload; не использовать `npm run build`/`dist-draft/` для staging.
3. До remote actions сравнить target identity, runtime modules, `dist/` и schema. `tgcloud status`/`diff` показывают локальный snapshot; `fetch` — удалённый snapshot без правки файлов. Не продолжать при неясной идентичности или неожиданном состоянии.
4. Не менять `tgcloud/schema.js` в 005B. Если позднее выяснится, что migration нужна, сначала представить exact schema diff, влияние на данные и план восстановления. `tgcloud push` не применяет migration; `tgcloud migrate` — отдельная операция с базой.
5. После отдельно разрешённого staging push подтвердить URL и deployed state, затем перейти к устройствам. `tgcloud run` исполняет код на платформе с реальной DB и может вызвать Bot API; для локальной проверки он не подходит.

| Изменение | План отката |
| --- | --- |
| Runtime и static files staging | Сохранить последний принятый commit и точный release payload. При одобренном rollback собрать эти bytes/commit и отдельным разрешённым push вернуть staging bot к ним. Если CLI сообщает concurrency conflict, остановиться и сверить состояние; не применять `push --force`. |
| Main Mini App URL staging | После отдельного подтверждения восстановить ранее записанный staging URL в настройке staging bot. Не менять production BotFather settings. |
| SQLite schema/data | В 005A/005B изменений нет. Serverless не выполняет migration при push и не документирует автоматический rollback. Не считать удаление schema declaration восстановлением данных; destructive migration и ручной восстановительный SQL требуют отдельного плана и разрешения. |
| Staging test records | До destructive QA владелец утверждает retention и процедуру очистки; фиксировать только агрегированный outcome без Telegram ID и строк записей. |

План не использует `tgcloud reset`, потому что команда уничтожает локальные изменения, и не предполагает, что вебхук можно безопасно переключить обратно. Telegram Serverless управляет webhook staging bot; любые sync/change actions остаются отдельным gate.

## Матрица физических устройств

До 005C владелец задаёт точные модели устройств и минимальные поддерживаемые версии. На каждом прогоне записывать дату, commit, OS/build, Telegram client/version, app viewport/orientation и результат. В отчёт не включать Telegram ID, username, init data, CLI tokens или незамаскированные личные чаты.

| Группа | Минимальная матрица | Проверки |
| --- | --- | --- |
| iOS Telegram | Не менее одного физического iPhone с текущей поддерживаемой iOS/Telegram и одного меньшего viewport/модели, если доступны | Launch, portrait/landscape если клиент разрешает, notch/dynamic island, home indicator, короткая высота, шторка/сворачивание, возврат из inactive |
| Android Telegram | Не менее одного физического Android устройства с текущей поддерживаемой OS/Telegram; включить устройство с вырезом/системной навигацией | Launch, portrait/landscape, top/bottom safe areas, короткая высота, back navigation, смена фокуса приложения и возврат |
| Browser-only | Safari/iOS и Chromium/Android либо доступные эквиваленты | Отдельный localStorage progress, отсутствие Telegram identity, reveal/summary, отсутствие автоматического Telegram fallback |
| Telegram аккаунты | Два заранее выделенных тестовых аккаунта; отсутствие второго — BLOCKED | Раздельный прогресс и privacy notice; не копировать ID в отчёт |

По каждому устройству пройти:

- Main Mini App launch и `/start` deep link; проверить, что staging bot, App ID и host согласуются с конфигурацией. Отказаться от любых production account/URL.
- Режимы EN→RU, RU→EN, quiz, listening и summary: ответ до reveal не раскрывает перевод, изображение, IPA, examples, alt или голос; после reveal оценка сохраняется, summary обновляется.
- SVG/WebP: poster-first, ожидаемая чёткость для viewport/DPR, запуск, frame 1, одноразовое завершение, Stop, Replay, общая настройка анимаций, OS reduced-motion preference, Telegram deactivate/reactivate и page hide/show. После возврата воспроизведение не должно запускаться автоматически.
- На выбранных анимированных карточках повторить повороты и короткий viewport; проверить, что Telegram chrome, вырезы и home indicator не закрывают controls, status или карточку.
- Listening запускать только вручную. Подтвердить локальный `en-US` voice; если системного голоса нет или он асинхронно не загрузился, зафиксировать штатное состояние ошибки/недоступности. Не считать системную запись voice доказательством работы кнопки приложения.
- Прогресс: rating с повторным нажатием, два аккаунта и browser-only профиль; убедиться, что Telegram progress не попал в localStorage, browser data не попала в Serverless, а доступная, но ошибочная Telegram API не переключила режим хранения.
- Очистку прогресса проверять только после подтверждения retention, backup/cleanup и удаления исключительно тестовых данных.

**Клавиатура:** текущий Mini App не содержит текстовых полей; единственный `<input>` — checkbox настройки анимации. Поэтому клавиатурное перекрытие внутри текущего учебного UI помечается `N/A`, а не `PASS`. Проверить, что касание кнопок, карточки и checkbox не открывает keyboard, и отдельно отметить, если поздняя версия добавит text input. Не вводить production/user data в Telegram chat для теста.

Для каждого результата использовать `PASS`, `FAIL`, `N/A` или `BLOCKED`, с коротким repro. Sanitized screenshot допустим только после проверки, что на нём нет username, ID, init data, test records или личного Telegram chat. Screenshots по умолчанию не нужны.

## Официальные источники, проверенные 22.12.2026

- [Telegram Serverless](https://core.telegram.org/bots/serverless/) — CLI 0.3.0, runtime SDK, `tgcloud.jsonc`, статический hosting, auth, `status`/`fetch`/`push`/`migrate`/`run` и конфликт revision.
- [Telegram Mini Apps](https://core.telegram.org/bots/webapps) — Main Mini App, BotFather, init data, lifecycle, viewport и safe-area insets.
- [Telegram Bot Features](https://core.telegram.org/bots/features/) — создание отдельного bot и путь BotFather `/mybots` → Bot Settings → Configure Mini App.
- [`@tgcloud/cli` on npm](https://www.npmjs.com/package/@tgcloud/cli) и локальная версия проекта 0.3.0 — поддерживаемая CLI команда и config schema.
- [Node.js releases](https://nodejs.org/en/about/previous-releases) и [Node.js 26.15.1 release](https://nodejs.org/en/blog/release/v26.15.1) — Node.js 26 LTS; 26.15.1 опубликован как security update 17.12.2026.

## Актуальная контрольная точка 005B

005A принят (PR #5 comment 7947839487) и объединён в main коммитом `9785d1ec8f6175ca57ed977f8021d15152db2fc4`. 005B остаётся локальной подготовкой staging Bot/App. Preflight привязывается к указанному reviewed source HEAD, а не имени временной ветки. Он немедленно останавливается при `TGCLOUD_TOKEN`, не читает credentials или arguments в этом случае, отвергает symlink/hardlink, проверяет владельца credentials на поддерживающих UID ОС и выдаёт sanitised errors. После merge его можно выполнять в отдельном worktree на принятом commit с отдельным staging CLI state. Два тестовых аккаунта обязательны для account-switch QA. URL после первого push не является предварительным условием подготовки. Любые Telegram-действия требуют отдельных разрешений. Эта контрольная точка заменяет прежние статусы 005A.

## Актуальная контрольная точка — подготовка staging identity

Локальный 005B принят (PR #6 comment 7950547160, exact HEAD `f94bc8cf156771c0fdbe4f33fb1e010e2b67c704`) и объединён в main коммитом `037e446b17a9988dead39440a1abc7f3d8c6f912`. Отдельный staging worktree создан на точном merge commit, все локальные release gates пройдены; путь и полный SHA-256 payload зафиксированы в [отчёте 005B](../codex/reports/005b-staging-worktree.md). `.tgcloud/` и credentials отсутствуют. Скриншоты BotFather подтверждают видимые настройки выбранного bot, но не production isolation, App ID или отсутствие исторических записей. До login/fetch нужна приватная сверка App ID и staging isolation и отдельное разрешение владельца; remote Telegram действия сейчас запрещены. Два test accounts обязательны перед account-switch QA.

## Актуальная контрольная точка — 005B подключение staging

PR #7 принят и объединён в main коммитом `b8bd89eebfbd37488818f30b7ab2f2c5e611589a`. Владелец подтвердил, что у выбранного staging bot нет действующих пользователей. После приватной сверки App ID preflight прошёл; fetch/status/diff показали пустые remote modules, schema, schedules и Mini App Files, revision 0 и webhook in sync. Sanitize report и план отдельно разрешаемых push/migration — [005B staging connect](../codex/reports/005b-staging-connect.md). Проверка не читала SQLite rows и не подтверждает отсутствие исторических данных. Push, migrate, run, webhook changes, BotFather configuration, Deploy, Merge и публикация запрещены; перед account-switch нужны два test accounts.

## Актуальная контрольная точка — 005C первый staging push

Первый staging push выполнен один раз. После него CLI snapshot показывает revision 1, 13 modules, все 162 static files up to date, чистый diff и webhook in sync. Push оставил две create-only schema changes; SQLite migration требует отдельного разрешения и не выполнялась. URL сообщён владельцу отдельно. Подробный санитизированный отчёт: [005C](../codex/reports/005c-first-staging-push.md). SQLite rows не проверялись; historical data не исключены.

## Актуальная контрольная точка — 005C SQLite migration

PR #9 первого staging push merged в `main` коммитом `b3633d3c4dc1562cb9f0c65398bab60bb0fa4afc`. Повторные preflight и fetch/status/diff подтвердили staging identity, revision 1, 13 modules, 162 static files, clean diff и webhook in sync. CLI 0.3.0 dry-run показал только две `create_table` операции, без существующих/незадекларированных таблиц. В плане отсутствует `CREATE INDEX` для объявленного `user_progress_user_generation_due_idx`, поэтому migration BLOCKED и `tgcloud migrate` не запускался; schema остаётся out of sync. CLI не предоставляет отдельный SQL/count command; `tgcloud run` запрещён. См. [санитизированный отчёт](../codex/reports/005c-sqlite-migration.md). Повторный push, `tgcloud run`, BotFather configuration, webhook changes, Merge, Deploy и production publication запрещены.

## Актуальная контрольная точка — 005C Main Mini App

SQLite migration принята (PR #10 Review 7987009651), merge `f08293afc0f91e88d84b02607558d5b4ed027554`. Активна `task/005c-main-mini-app`. Владелец разрешил подготовку и настройку Main Mini App существующего staging bot. Codex повторяет разрешённые preflight/fetch/status/diff и migration dry-run: revision 1, 13 modules, 162 files, clean diff, webhook/schema in sync; подтверждает фактический HTTPS Mini App URL приватно владельцу, сверяет официальную инструкцию BotFather и готовит короткий checklist. Владелец самостоятельно настраивает Main Mini App с проверенным URL; не публиковать в каталогах, не рекламировать, не менять webhook, не выполнять push/migrate/run. Main Mini App configuration делает точку входа доступной пользователям, знающим bot username; это не приватный access control. Если требуется строгая изоляция, остановиться до настройки и согласовать её. После настройки владелец подтверждает результат без credentials; первый запуск только как согласованный staging smoke test, полноценные device/data QA отдельно, два test accounts обязательны. Сохранить санитизированный отчёт и PR. Не сохранять App ID/URL/token в Git. Production publication запрещена. Эта запись заменяет предыдущие статусы.
