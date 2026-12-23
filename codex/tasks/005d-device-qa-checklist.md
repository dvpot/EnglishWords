# Task 005D — физический iOS и Android QA

**Статус:** checklist подготовлен; физические проверки не выполнялись
**Предпосылка:** Main Mini App настроен; первичный staging smoke test владельца — PASS по шести проверкам. Это не заменяет проверку клиента и OS на устройстве.

## Автоматические проверки без физических устройств

Перед владельческим device run проверить точный PR HEAD и его CI. На commit `25f3863e7037de8147e9d1db42398377b595fe6f` GitHub CI run #415 прошёл. Изменения этого PR пока документационные; перед Merge CI должен пройти уже на окончательном PR HEAD.

| Автоматизация | Что покрывает | Граница результата |
|---|---|---|
| `npm run check` в CI на Node.js 26.15.1 | Unit tests, каталоги и Serverless validators, Chromium browser QA учебных режимов и прогресса, анимационные QA и mobile preflight | Не доказывает поведение Telegram WebView, системных голосов и OS lifecycle |
| `npm run task:004:mobile-qa` (включён в `check`) | 48 Chromium сочетаний: шесть viewports, DPR 1–4, light/dark system preference; overflow, короткий viewport, reveal privacy, controls и устаревающие media requests | Эмулированный Chromium viewport, не физические safe areas или Telegram chrome |
| `learning-modes-browser-qa.mjs`, `progress-browser-qa.mjs` и соответствующие unit tests | EN→RU, RU→EN, quiz reveal, summary refresh, локальный и Telegram progress contracts, ошибки и повторы | Telegram API и storage запускаются через test doubles; реальные аккаунты/DB не используются |
| B13/B14 lifecycle validators и SVG/WebP runtime tests/QA | Manifest/SHA, poster-first, выбор варианта, frame 1, Stop/Replay, reduced motion и inactive/page lifecycle | Не проверяет GPU, декодирование и lifecycle конкретного телефона |
| `tests/speech.test.mjs` и browser checks | Выбор/ошибки speech runtime и отсутствие автоматического запуска по тестовым сценариям | Не подтверждает наличие, произношение или качество системного `en-US` voice |
| `npm run validate:release`; при изменении payload — `npm run build:release` и проверка static payload | Целостность release content/assets и полный static file set до staging | Не требует Telegram-команд; текущий документационный PR payload не меняет |

Не добавлять ручные device claims к этим результатам. Если точный PR HEAD имеет зелёный CI и payload не менялся, повторный локальный прогон тех же suite не нужен. Если менялись runtime или assets, запустить release gates до устройства; Telegram Serverless операции для этого не требуются.

## Ручные проверки владельца на устройствах

Минимум — один физический iPhone и один физический Android, с поддерживаемыми моделями, OS и Telegram client versions, которые владелец подтверждает до прогона. Использовать только staging bot и выделенный staging account. В отчёт записывать модель/OS build/Telegram version, дату и tested commit; не записывать username, ID, init data, личные чаты или пользовательские строки.

На каждом устройстве пройти:

1. **Запуск и Telegram WebView.** Открыть Main Mini App из профиля staging bot. Подтвердить загрузку начального экрана, основные controls/assets и работу внутренней навигации. Закрыть Mini App и повторно открыть его.
2. **Viewport и safe area.** Проверить portrait и доступный landscape, короткую высоту, верхнюю область/notch или Dynamic Island, нижнюю системную область/home indicator или Android navigation bar. Ни карточки, ни controls, status или навигация не должны обрезаться Telegram chrome или системными inset.
3. **Учебные режимы и privacy до reveal.** Пройти EN→RU, RU→EN и quiz. До reveal правильный перевод, картинка, IPA, examples, alt и голос ответа не должны раскрываться; после reveal ожидаемый ответ и controls должны быть доступны. Проверить summary refresh после допустимого учебного действия.
4. **Озвучивание.** В listening режиме запустить воспроизведение явным нажатием. Проверить, что приложение произносит нужное слово локальным `en-US` voice, не говорит автоматически при открытии/смене карточки и показывает штатный результат при недоступном voice или ошибке. Зафиксировать отсутствие системного голоса как `N/A`/`BLOCKED`, а не `PASS`.
5. **Анимации.** На одной SVG и одной Animated WebP карточке проверить сначала poster, ручной Start, первый frame, завершение один раз, Stop и ручной Replay. Переключить общий animation setting и OS reduced-motion preference. После сворачивания/возврата Telegram, перехода приложения в background/foreground и повторного открытия анимация не должна стартовать сама; продолжение — только через Replay.
6. **Back/close/lifecycle.** Проверить Telegram back/close, Android system back или iOS close gesture, повторный вход и возврат из background. Не должно быть зависшего overlay, случайного выхода из учебного flow или автоматического запуска анимации.
7. **Клавиатура.** В текущем UI нет текстовых полей, поэтому ввод и перекрытие keyboard — `N/A`. Нажатия на карточку, кнопки и checkbox не должны неожиданно открывать клавиатуру.
8. **SRS запись — отдельный разрешённый шаг.** Не нажимать оценку и не очищать прогресс, пока владелец не подтвердил staging retention/cleanup и использование тестовой записи. После подтверждения можно проверить один rating и summary refresh; account-switch и CAS acceptance относятся к 005E.

Для каждого пункта поставить `PASS`, `FAIL`, `N/A` или `BLOCKED`, добавить короткий sanitized reproduction и platform-specific note. Не прикладывать screenshots/logs, если в них могут быть Telegram identity, записи прогресса или личные данные.

## Ответственность владельца

- Подтвердить точные модели устройств и минимальные OS/Telegram версии, которые входят в support target.
- Провести все физические действия и предоставить компактный sanitized итог отдельно для iOS и Android. Browser automation не может дать эти результаты.
- Для любого SRS write заранее определить staging retention и cleanup; без этого оценка остаётся `BLOCKED`.
- Account-switch не выполнять в 005D. Для него нужны два выделенных аккаунта и отдельный 005E gate.
- Остановиться, если идентичность staging неясна или появляется production контекст. Не менять BotFather, webhook или deployed modules в ходе этого checklist.

В рамках подготовки checklist не выполнялись физические прогоны, SRS writes, account-switch или Telegram Serverless команды.
