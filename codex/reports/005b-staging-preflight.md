# Task 005B — исправления Review R1–R4

## Контрольная точка

- Исправляется PR #6 после Review [7949155639](https://github.com/dvpot/EnglishWords/pull/6#issuecomment-7949155639) на прежнем HEAD `1d12ee2cf218655280cfe3a3850a0f6997e3a04f`.
- Рабочая ветка PR — `task/005b-staging-identity`; preflight больше не требует эту или какую-либо другую branch.
- Bot/App identity и настоящие staging credentials владельца не предоставлены. BotFather, Telegram Serverless CLI, Telegram API и удалённые staging checks не запускались.

## Проверенное поведение CLI 0.3.0

`package-lock.json` закрепляет `@tgcloud/cli` 0.3.0 и npm tarball integrity `sha512-/RitNeSQ3TEbr8gSlHTs47NQGqxQMGfzIPzF5asvHW4wbhMPn7sk5cEKREnLVG093F6UEW/Ef3YkcndnVbem4g==`. Исходник установленного пакета `node_modules/@tgcloud/cli/src/core/credentials.js` имеет SHA-256 `bc5b2726caf519a9462b63e114349a0bf278a9bc0af746eccba39cc9534cd71d`.

- `TOKEN_FORMAT` допускает `app<digits>:<URL-safe secret>` по regex `/^app\d+:[A-Za-z0-9_-]+$/`.
- `saveCredentials()` пишет `.tgcloud/credentials` как JSON `{ "token": "..." }` с завершающим newline и mode `0600`.
- `resolveToken()` и `peekToken()` сначала выбирают truthy `TGCLOUD_TOKEN`, затем сохранённый `.tgcloud/credentials` token. Пустое env значение для самого CLI считается unset.
- Preflight намеренно строже CLI: останавливается при наличии переменной даже с пустым значением.

## Исправления

- **R1 — branch-independent source binding.** Убран `EXPECTED_BRANCH`. Preflight работает в корне текущего Git worktree и требует точный полный HEAD, переданный как reviewed source commit. В инструкцию добавлен post-merge запуск из отдельного worktree на принятом commit; локальное `.tgcloud/` состояние там должно содержать только staging identity.
- **R2 — безопасный вывод.** Ошибки разбора CLI credentials JSON и аргументов теперь фиксированы и не содержат ввод/данные файла. Регрессии запускают CLI на синтетическом malformed credentials и token-like аргументе и проверяют stdout/stderr.
- **R3 — изоляция credentials.** Credentials должны быть regular direct file, owner-only, с одной hard link и владельцем текущего UID там, где ОС предоставляет UID. Symlink и ранее проверяемые Git ignore условия сохраняются.
- **R4 — немедленный fail-closed.** Наличие `TGCLOUD_TOKEN` возвращает единственную ошибку до разрешения worktree, чтения файлов, разбора аргументов или запуска subprocess. Это проверено для непустого и пустого значения; CLI также ставит env guard перед аргументами.

Основная функциональность приложения, каталог 150 ID, SRS v1, media, API и server schema не менялись.

## Проверки

- `node --test tests/staging-preflight.test.mjs` — PASS, 17/17 synthetic tests, включая stdout/stderr, hard link, UID, пустой/непустой `TGCLOUD_TOKEN`, malformed JSON и branch-independent exact HEAD.
- `npm run check` — PASS, 201/201 tests, content/catalog/Serverless validators, browser/runtime QA и 48-case mobile matrix. Локально Node.js 24.24.0 и npm 11.21.3; Node.js 24 не удовлетворяет закреплённому `engines.node` `>=26.15.1 <27`. Точный CI для PR запускает pinned Node.js 26.
- `npm run validate:release` — PASS: 150 catalog entries/assets, 2 SVG и 6 SHA-bound Animated WebP.
- `npm run build:release` — PASS: 162 release files, SHA-256 `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`.
- `git diff --check` — PASS.

Реальный staging preflight не выполнялся: App ID и staging credentials владельца отсутствуют, а `tgcloud login` и любые Telegram-операции не разрешены. Отчёт и локальная проверка не доказывают удалённую identity.
