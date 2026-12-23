# Task 005C — staging Main Mini App

**Статус:** staging activation завершена; владелец подтвердил Main Mini App и первичный smoke test PASS. Физический device QA остаётся в 005D.
**Актуализировано:** 2026-12-23 13:58 UTC (21:58 Asia/Singapore)
**Рабочая ветка:** `task/005c-main-mini-app`
**PR #10:** merged в `main`, commit `f08293afc0f91e88d84b02607558d5b4ed027554`
**Owner evidence:** commit `25f3863e7037de8147e9d1db42398377b595fe6f`, [PR #11 comment 7994927097](https://github.com/dvpot/EnglishWords/pull/11#issuecomment-7994927097)

## Повторная staging-проверка

На отдельном staging worktree `staging:preflight` прошёл под закреплёнными Node.js 26.15.1 и npm 11.21.3. Проверка подтвердила ожидаемую staging identity, source HEAD `037e446b17a9988dead39440a1abc7f3d8c6f912`, чистое состояние worktree и 162 static files с ожидаемым payload. Значения App ID и фактического URL в Git не записывались.

После `tgcloud fetch` snapshot подтвердил revision 1 и 13 modules. `tgcloud status` подтвердил webhook in sync, все 162 static files up to date и чистую рабочую директорию. `tgcloud diff` вернул `No changes.` Migration dry-run вернул `No schema changes. Database is in sync with the deployed tgcloud/schema.js.` Фактический HTTPS hosting URL CLI показал в статусе; владелец получил его отдельно в чате Codex. Сам URL и App ID в отчёт не включены.

## Main Mini App и первичный smoke test

Владелец подтвердил, что Main Mini App настроен. По комментарию #7994927097 все шесть проверок первичного smoke test получили PASS:

1. запуск внутри Telegram;
2. открытие главного экрана;
3. загрузка изображений;
4. доступность учебных режимов;
5. навигация;
6. повторное открытие.

Это owner-reported smoke evidence. Клиент/OS и их версии, account isolation и наличие или отсутствие SQLite writes этим подтверждением не установлены. Отчёт не утверждает, что во время smoke test не было записей. Независимая проверка на физических iOS/Android устройствах остаётся 005D; progress/privacy/account-switch проверки остаются отдельным gate 005E.

## Пределы и следующие шаги

Codex не выполнял `tgcloud push`, `tgcloud migrate`, `tgcloud run` или webhook changes. BotFather configuration выполнена владельцем. App ID, URL, credentials, bot username, Telegram IDs и тестовые пользовательские записи в Git не сохранены. Production publication не разрешена.

Для Task 005D подготовлен [физический device QA checklist](../tasks/005d-device-qa-checklist.md). Он отделяет browser/CI automation от проверок, которые владелец должен выполнить на реальных устройствах, и не запускает SRS write или account-switch без соответствующих data-retention условий.

Официальные инструкции: [Telegram Mini Apps](https://core.telegram.org/bots/webapps) описывает Main Mini App и BotFather; [Telegram Serverless](https://core.telegram.org/bots/serverless/) описывает Mini App hosting.
