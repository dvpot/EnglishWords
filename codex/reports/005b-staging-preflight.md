# Task 005B — локальный staging identity preflight

## Контрольная точка

- База: PR #5 merged в `main`, commit `9785d1ec8f6175ca57ed977f8021d15152db2fc4`.
- Рабочая ветка: `task/005b-staging-identity`.
- Ветка синхронизирована с актуальным `origin/main` после разрешения владельца использовать необходимые GitHub операции.
- Реальный staging Bot/App ID и CLI credentials не предоставлены. BotFather configuration, Telegram Serverless CLI и удалённые staging checks не запускались.

## Что добавлено

`scripts/staging-preflight.mjs` и `npm run staging:preflight` выполняют только локальные проверки:

- `TGCLOUD_TOKEN` должен отсутствовать в окружении, включая переменную с пустым значением.
- Запуск должен идти из корня ветки `task/005b-staging-identity` с чистым source tree и заданным полным Git HEAD.
- `.tgcloud` и `.tgcloud/credentials` должны быть обычными локальными объектами внутри worktree; symlink запрещён, credentials должны быть Git-ignored и иметь owner-only permissions.
- CLI token проверяется в памяти по формату установленного `@tgcloud/cli` 0.3.0; App ID сверяется с ожидаемым владельцем. Ни token, ни App ID не выводятся, а token удаляется из окружения дочерних процессов.
- Node.js сравнивается с `.nvmrc` и `engines.node`, npm — с `packageManager`.
- `dist/` проходит существующий `validateStaticPayload`; полный payload SHA-256 сравнивается с заданным владельцем digest.

Функция не вызывает `tgcloud`, Bot API, Telegram endpoints или сетевые процессы. Схема БД, SRS v1, каталог 150 ID, manifest, media и гарантии Task 003 не менялись.

## Инструкция владельцу

Владелец создаёт или выделяет отдельные staging bot и Serverless app, фиксирует Bot ID/username и App ID вне репозитория и позднее задаёт тестовые аккаунты, устройства/версии клиентов и retention. Main Mini App URL появляется только после отдельно разрешённого staging push. Краткая последовательность, требуемые параметры и команда находятся в [инструкции staging](../../docs/STAGING_AND_DEVICE_QA.md).

Для успешного реального preflight нужны ожидаемые App ID, source HEAD и release payload SHA-256, а также saved CLI credentials в отдельном staging worktree. До отдельного разрешения на `tgcloud login` этот последний input отсутствует.

## Проверки

- `node --test tests/staging-preflight.test.mjs` — PASS, 11/11 synthetic tests: изолированный state/payload; заданный и пустой `TGCLOUD_TOKEN`; чужой App ID; credentials и `.tgcloud` symlink; dirty source и другая ветка; несовпадающие Node/npm, HEAD и payload digest; расширенные credentials permissions; лишний файл в `dist`.
- `npm run check` — PASS на Node.js 24.24.0, npm 11.21.3; 195/195 unit tests, content/catalog/Serverless validators и все browser QA. Node.js 24 не удовлетворяет проектному `engines.node` `>=26.15.1 <27`; проверка не заменяет запуск на закреплённой версии.
- `npm run validate:release` — PASS: 150 catalog entries, 150 static assets, 2 SVG и 6 SHA-bound Animated WebP.
- `npm run build:release` — PASS: локальный payload из 162 файлов, SHA-256 `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`.
- `git diff --check` — PASS.

Локальный проверочный payload не опубликован. Команда не запускалась против настоящего `.tgcloud/credentials`: expected App ID и staging credentials владельца отсутствуют, а `tgcloud login` запрещён в 005B. Зелёный локальный suite на Node.js 24 не подтверждает target identity, Node.js 26 или Telegram WebView/device поведение; эти gates остаются на последующие этапы.
