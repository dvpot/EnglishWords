# Task 004A — контрольная точка учебных режимов

**Статус:** 004A реализован в PR #4 на `task/004-learning-modes`. Промежуточный Review R1–R4 ([comment 7920826886](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7920826886)) исправлен; реализация и регрессии записаны в [контрольной точке 004B](004b-svg-runtime-checkpoint.md). Merge, Release, Deploy, remote migration и Telegram publication не выполнялись.

## Реализовано

- Сохранена существующая очередь SRS: наступившие повторения идут раньше новых карточек. UI показывает причину выбора карточки.
- Добавлены режимы EN→RU, RU→EN, выбор ответа, аудирование и сводка. RU→EN — начальный режим.
- Вопросы с выбором ответа показывают четыре уникальных варианта одного `partOfSpeech`. Убраны известные пары с перекрывающимися значениями: `do/make`, `get/take`, `hear/listen`, `in/on`, `near/next to`, `say/speak`, `look/see`. Когда не набираются три однозначных distractor-карточки, приложение предлагает раскрыть карточку.
- Правильность ответа не меняет SRS. Только отдельная оценка «Запомнил» или «Повторить» вызывает существующий `saveReview`; повторная оценка текущей карточки блокируется.
- До раскрытия ответа скрыты изображение и alt, IPA, примеры и кнопки речи. Аудирование требует доступного голоса `en-US`, начинается только по нажатию и подписано как синтез речи, а не запись носителя.
- Сводка использует текущие summary-поля и существующие `reviewCount` / `againCount`. Новые метрики, API, таблицы, идентификаторы, история ответов или персональные данные не добавлялись.

## Инварианты и границы

- Сохранены утверждённый SRS v1, методы `getNextEntry` / `saveReview`, CAS `revision` / `generation`, безопасный retry очистки и раздельное browser/Telegram хранение.
- Каталог и production manifest не менялись: остаются 150 утверждённых статических ресурсов, 150 проверенных IPA и две утверждённые SVG-сцены.
- Runtime SVG и импорт Animated WebP в 004A не включались. Значения анимаций и SHA-bound review gates вынесены в [технический план 004B/004C](../tasks/004b-004c-animation-plan.md).
- Playwright Chromium проверяет браузерный UI; проверка не заявляется как Telegram WebView или физическое устройство QA.

## Проверки

- `npm run check` — **PASS**; unit suite 161/161, валидаторы контента и animation candidates, release draft reproducibility, browser QA приложения и прогресса, новый learning modes QA, animation pilot v1/v2 и 002C-B browser QA.
- `npm run validate:release` — **PASS**; 150 карточек, 150 статических ресурсов, 2 утверждённые анимации.
- Новый браузерный QA проверяет скрытие ответа до reveal, четыре варианта, отсутствие записи SRS при quiz-ответе, сохранение после явной оценки, ручное en-US аудирование, сообщение о синтезе и layout 320×568.
- Регрессионные browser QA Task 003 проверяют SRS progress и отсутствие перехода в browser-only storage при ошибках Telegram endpoint.

## Предмет промежуточного Review

1. Подтвердить направления режимов и понятность разделения проверки ответа и самооценки SRS.
2. Проверить политику distractor-ов и fallback на карточку с раскрытием при нехватке безопасных вариантов.
3. Проверить описание аудирования и достаточность сводки без добавления новых метрик.
4. Сверить техплан 004B/004C с утверждёнными SHA, poster-first поведением, таймингами SVG и параметрами B11 Animated WebP.

После Review продолжать отдельными этапами: реализация SVG runtime, независимые schema/validator/importer/runtime Animated WebP после SHA-bound Review, затем mobile-first матрица 004D.

## Исправления Review 004A R1–R4

- **R1 — раскрытие ответа.** `renderCardDetails` теперь единолично управляет видимостью полей. До quiz answer остаются скрыты слово, перевод, IPA, примеры, poster/alt и speech controls. После выбора раскрывается вся карточка, включая английское написание в listening; режимное переключение и rated-card state покрыты browser regression.
- **R2 — summary races.** Каждый запрос получает generation token. Выход из summary и начало удаления инвалидируют in-flight ответ; только последний запрос summary может обновить поля. После delete завершившаяся summary перезапрашивается.
- **R3 — speech lifecycle.** Аудирование допускает только голос en-US с `localService === true`. Есть понятное описание локального синтеза и отказа от remote voice, обработчик async utterance error, повторная проверка исчезнувших voices и остановка речи при mode switch, summary, document visibility/pagehide и Mini App deactivation. Activation не запускает речь автоматически.
- **R4 — реальный каталог.** Регрессия перебирает все 3,359 пары карточек одного POS из 150 записей в EN→RU и RU→EN. Заблокированы девять неоднозначных пар: bathroom/room, do/make, get/take, go/walk, hear/listen, in/on, near/next to, say/speak, look/see. Fallback остаётся у `up` (ew-0149) и `down` (ew-0150) в обоих направлениях.

Повторный полный check и SVG/runtime результаты описаны в [отчёте 004B](004b-svg-runtime-checkpoint.md).
