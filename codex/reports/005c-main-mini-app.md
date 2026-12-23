# Task 005C — staging Main Mini App

**Статус:** read-only staging verification завершена; BotFather configuration и первый smoke test ожидают владельца
**Актуализировано:** 2026-12-23 13:25 UTC (21:25 Asia/Singapore)
**Рабочая ветка:** `task/005c-main-mini-app`
**PR #10:** merged в `main`, commit `f08293afc0f91e88d84b02607558d5b4ed027554`

## Повторная staging-проверка

На отдельном staging worktree повторный `staging:preflight` прошёл под закреплёнными Node.js 26.15.1 и npm 11.21.3. Проверка подтвердила ожидаемую staging identity, source HEAD `037e446b17a9988dead39440a1abc7f3d8c6f912`, чистое состояние worktree и 162 static files с ожидаемым payload. Значения App ID и фактического URL в Git не записывались.

После `tgcloud fetch` snapshot подтвердил revision 1 и 13 modules. `tgcloud status` подтвердил webhook in sync, все 162 static files up to date и чистую рабочую директорию. `tgcloud diff` вернул `No changes.` Migration dry-run вернул `No schema changes. Database is in sync with the deployed tgcloud/schema.js.` Фактический HTTPS hosting URL CLI показал в статусе; владелец получил его отдельно в чате Codex. Сам URL и App ID в отчёт не включены.

В рамках этого этапа не выполнялись `tgcloud push`, `tgcloud migrate`, `tgcloud run`, BotFather configuration, webhook changes или пользовательские записи. Проверка БД ограничилась schema sync; строки не читались.

## Чеклист владельцу: Main Mini App в BotFather

Перед включением учесть: Main Mini App добавляет публичную точку входа. Приложение смогут открыть пользователи, знающие username staging bot; настройка не ограничивает доступ только владельцем или тестовыми аккаунтами. Если такое раскрытие staging нежелательно, остановиться до включения и отдельно согласовать изоляцию.

1. В BotFather открыть `/mybots` и выбрать именно staging bot, сверив его профиль.
2. Открыть **Bot Settings → Configure Mini App → Enable Mini App**.
3. Вставить HTTPS URL, переданный владельцу в чате Codex, и сохранить настройку.
4. Открыть профиль staging bot и проверить появление кнопки запуска Mini App. Не менять webhook и другие настройки бота.
5. Подтвердить в PR только факт успешной настройки или краткую sanitized ошибку. Не прикладывать URL, App ID, token, username тестовых аккаунтов или пользовательские данные.

Настройку выполняет владелец. В этом этапе Codex BotFather не меняет.

## Чеклист первого staging smoke test

Проводить после того, как владелец подтвердит настройку Main Mini App. Это короткая проверка входа; она не заменяет физический Telegram/WebView, privacy, progress или account-switch QA Task 005.

1. Открыть профиль staging bot и запустить Mini App с появившейся кнопки.
2. Убедиться, что Telegram WebView открыл HTTPS staging app, начальный экран отрисовался, видны основные карточки и статические ресурсы, навигация открывает и закрывает учебные экраны.
3. Закрыть Mini App и открыть снова; проверить обычную загрузку и отсутствие очевидной ошибки состояния.
4. Не нажимать оценку SRS, очистку прогресса или иные действия, сохраняющие/удаляющие данные. Не выполнять account-switch и не использовать production аккаунт или бот.
5. Записать `PASS`, `FAIL` или `BLOCKED` и краткую sanitized причину. Не сохранять Telegram ID, init data, username, пользовательские записи или несантитизированные screenshots/logs.

Для account-switch и проверки изоляции прогресса позже потребуются два выделенных test accounts и отдельный QA gate. В этом этапе smoke test ещё не выполнен, поскольку BotFather configuration остаётся за владельцем.

## Проверки и ограничения

- `staging:preflight` — PASS.
- `tgcloud fetch` — snapshot revision 1, 13 modules.
- `tgcloud status` — webhook in sync; 162 static files up to date; clean working directory.
- `tgcloud diff` — `No changes.`
- `tgcloud migrate --dry-run` — `No schema changes`; database in sync.
- `tgcloud push/migrate/run`, BotFather actions, webhook changes, merge и production publication не выполнялись.
- Локальные тесты не запускались: изменены только отчёт и контрольные точки документации.

Официальные инструкции: [Telegram Mini Apps](https://core.telegram.org/bots/webapps) описывает Main Mini App и BotFather; [Telegram Serverless](https://core.telegram.org/bots/serverless/) описывает hosting и URL приложения.

## Подтверждение владельца — 23.12.2026

Main Mini App настроен. Первичный Smoke Test — PASS, все шесть проверок подтверждены владельцем: запуск внутри Telegram, главный экран, изображения, учебные режимы, навигация, повторное открытие. Это owner-reported smoke evidence, не независимый device QA. Платформа, версия клиента, account isolation и отсутствие записей не подтверждены. Production publication не разрешена. Следующий gate — Review/Merge PR #11 и активация 005D, физические iOS/Android проверки отдельно.
