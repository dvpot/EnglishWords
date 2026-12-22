# Task 005B — подготовка staging worktree

## Результат

Отдельный staging worktree подготовлен на принятом merge commit `037e446b17a9988dead39440a1abc7f3d8c6f912`. Worktree находится по пути `/home/dvpot/projects/github/EnglishWords-staging-037e446`, detached HEAD совпадает с указанным source SHA. Рабочая ветка документации и PR — `task/005b-staging-setup`.

В staging worktree нет `.tgcloud/` и CLI credentials; переменная `TGCLOUD_TOKEN` не задана. После проверки source tree чистый, локальный release output `dist/` содержит 162 файла и игнорируется Git.

## Среда и проверки

Проверки выполнены в staging worktree на Node.js 26.15.1 и npm 11.21.3. Node.js был взят из официального Linux x64 archive; SHA-256 архива сверён с `SHASUMS256.txt`.

- `npm ci` — PASS: установлено 44 пакета, найдено 0 уязвимостей.
- `npm run check` — PASS: 201/201 тестов; content, Serverless module и browser/runtime QA завершились успешно. Task 004D прошёл 48 сочетаний viewport × DPR × system color scheme и дополнительную проверку короткого viewport/stale media. Последние animation QA прошли без ошибок.
- `npm run validate:release` — PASS: 150 catalog entries/assets, 2 approved SVG и 6 SHA-bound Animated WebP.
- `npm run build:release` — PASS: локально сформирован payload из 162 файлов. Полный SHA-256 payload: `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`.

Build и проверки не изменяют source commit и не публикуют payload.

## Staging identity

По предоставленным владельцем скриншотам BotFather у выбранного существующего bot Serverless включён, CLI Access доступен, deployed handlers/endpoints/tasks/library files и Mini App files отсутствуют, webhook отмечен In sync. Это визуальная проверка текущего экрана; она не устанавливает отсутствие исторических данных, production use или целевую Serverless App identity.

Настоящие App ID и credentials в репозиторий не добавлялись. `npm run staging:preflight` не запускался: локального staging CLI state и ожидаемого App ID нет. Staging identity остаётся неподтверждённой до приватной сверки App ID и подтверждения, что выбранная среда изолирована от production. Перед будущим account-switch QA нужны два отдельных test accounts.

В этой работе не запускались BotFather configuration, `tgcloud login/fetch/push/migrate/run`, webhook changes, Telegram API calls, Merge, Deploy или публикация. Эти действия остаются за отдельным разрешением.
