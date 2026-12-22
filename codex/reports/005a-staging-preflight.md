# Task 005A — staging и Telegram Device QA: локальная подготовка

**Статус:** PR #5 открыт для независимого Review. Bot/App identity и физический staging QA не запускались.

## Контрольная точка

- Целевой branch: `task/005-staging-and-telegram-clients`.
- Локальная база при запуске проверок: `7dac66bdc98e88026dade64ec01eeb070b697032` (Task 004 PR head, потом объединённый в main коммитом `24c3153fbe3bfa4d96ea1ec3ae99462da9818aa5`). Изменения 005A на момент проверки были в рабочем дереве.
- Read-only GitHub snapshot до публикации изменений: branch `task/005-staging-and-telegram-clients` существовал на `b63f5f7187ab9a1cb3f476584d690dac557cb591`; открытого PR #5 не было. После тестов выполнен read-only `git fetch` и обычный rebase локального commit поверх branch activation HEAD; remote history сохранена без force-push.
- Для activation commit `b63f5f7` отдельного GitHub Actions push run не было. После создания PR #5 оба CI результата на HEAD `7afab82bd65e4cc8123bb839960db8293ef58929` прошли: [push run #373](https://github.com/dvpot/EnglishWords/actions/runs/51008905193) и [PR run #374](https://github.com/dvpot/EnglishWords/actions/runs/51008998534). В обоих запущен полный workflow на Node.js 26.15.1.

## Текущие официальные контракты

Telegram Serverless на 22.12.2026 документирует CLI 0.3.0, runtime SDK import `sdk`, относительные `.js` imports, root `tgcloud.jsonc`, статический hosting и раздельные команды. `push` отправляет runtime/static payload атомарным batch и приводит набор модулей к локальному дереву; сначала требуется готовая сборка. `migrate` отдельно меняет schema database. `run` исполняет локально собранный модуль в платформе с реальной DB и может вызвать Bot API. `status`/`diff` работают offline по последнему snapshot, а `fetch` читает актуальное удалённое состояние без изменения рабочих файлов.

Bot/App identity определяется токеном `app<id>:<secret>`, который CLI сохраняет локально в `.tgcloud/credentials` (или получает через `TGCLOUD_TOKEN`). BotFather CLI access token отличается от Bot API token. Поэтому настоящий staging separation требует выделенного bot/app и чистого staging `.tgcloud/` state. Корневой `tgcloud.jsonc` задаёт `static.source: "dist"` и не является environment profile. Отдельный `tgcloud.staging.jsonc` не нужен и официально не подхватывается CLI.

Официальные страницы Telegram Mini Apps документируют Main Mini App BotFather setup, `safeAreaInset`, `contentSafeAreaInset`, `isActive`, lifecycle events и проверку init data на сервере. Текущий Mini App задаёт `viewport-fit=cover` и CSS `env(safe-area-inset-*)`; Telegram safe-area и физический WebView остаются ручной QA задачей. В UI нет text fields; единственный `<input>` — checkbox настройки анимации, поэтому native keyboard overlap фиксируется `N/A`, пока приложение не добавит текстовый ввод.

Проверены источники: [Telegram Serverless](https://core.telegram.org/bots/serverless/), [Telegram Mini Apps](https://core.telegram.org/bots/webapps), [Telegram Bot Features](https://core.telegram.org/bots/features/), [`@tgcloud/cli` npm package](https://www.npmjs.com/package/@tgcloud/cli), [Node.js releases](https://nodejs.org/en/about/previous-releases), [Node.js 26.15.1](https://nodejs.org/en/blog/release/v26.15.1). Полный staging guide с owner steps и устройствами: [STAGING_AND_DEVICE_QA](../../docs/STAGING_AND_DEVICE_QA.md).

## Версии и проверки

- Закреплённая конфигурация обновлена на Node.js 26.15.1 LTS и npm 11.21.3. Актуальный `.nvmrc`, `package.json`, `package-lock.json` и CI согласованы; CI теперь запускается также для `task/005-staging-and-telegram-clients`. Локально доступна только Node.js 24.24.0, вне `engines.node` диапазона `>=26.15.1 <27`; это ограничение нужно учитывать при Review.
- Установленный CLI: `@tgcloud/cli` 0.3.0. Остальные версии: Vite 8.4.3, Ajv 8.20.0, Playwright 1.66.0.
- `npm run check` — прошёл на локальной Node.js 24.24.0: 184/184 unit tests, content/catalog/Serverless validators, Chromium browser QA, progress/privacy mocks, SVG/WebP lifecycle QA, 48 mobile viewport×DPR×color-scheme combinations и обе animation QA suites. Локальный Node 24 не подтверждает проектный engine; точный PR HEAD затем прошёл Node 26 CI #373/#374. Ни один результат не заменяет физические Telegram клиенты.
- `npm run validate:release` — PASS: 150 catalog entries, 150 static assets, 2 SVG animations, 6 SHA-bound Animated WebP variants.
- `npm run build:release` — PASS, локальный payload из 162 файлов. Совокупный SHA-256: `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`. Payload не публиковался.
- `git diff --check` — PASS.

## Границы

В 005A не использовались Bot/App ID, Bot API token, CLI access token или пользовательские Telegram records. Выполнен только read-only Git fetch для синхронизации целевой ветки. Команды `tgcloud login`, `status`, `diff`, `fetch`, `push`, `migrate`, `run`, webhook actions и BotFather configuration не выполнялись. Schema, SRS v1, каталог 150 ID, B11 media и Task 003 CAS/cleanup/isolation guarantees не менялись.

Пока не подтверждены Bot/App identity, staging URL, аккаунты, устройства/версии клиентов, retention и cleanup owner. Они являются входом в 005B–005F; принятие этого локального пакета не означает staging acceptance или production/privacy approval.
