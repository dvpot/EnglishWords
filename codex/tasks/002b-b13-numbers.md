# Task 002B-B13 — числительные

Статус: B13 v1 импортирована после финального технического Review ACCEPT 9/9 ([PR #2 comment 7866367124](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866367124)) и SHA-bound решения владельца ([PR #2 comment 7866774977](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866774977)). B13-T01 устранён lifecycle-aware SHA verifier и regression tests. Штатные dry-run/import/повторный idempotency call завершились успешно; production manifest — 141 approved / 9 planned. Следующий gate — независимый post-import Review ChatGPT. B14 до его ACCEPT не активировать. Визуальный Review — ACCEPT 9/9, comment 7853576918; основание активации — B12 post-import ACCEPT и разрешение владельца, comment 7852097881.

## До начала

- Прочитать общий [brief B13](../../docs/content/B13_NUMBERS.md), [style guide](../../docs/content/IMAGE_STYLE_GUIDE.md), [pipeline](../../docs/content/CONTENT_PIPELINE.md), [reference prompts](../../docs/content/REFERENCE_PROMPTS.md), [animation decision](../../docs/content/ANIMATION_OWNER_DECISION.md), общий workflow и active task.
- Проверить производство чисел: точное число одинаковых яблок, без числовых надписей, дополнительные предметы отсутствуют.
- Не изменять утверждённый `ew-0133 three`, его статический WebP, SHA и SVG-анимацию.

## Выполнение

1. Создать по одной отдельной композиции на каждый ID из утверждённого центрального мотива `ew-0133`. Честно записать программный способ создания; промпты ImageGen не выдумывать.
2. Сохранить source PNG, master PNG 1024×1024 и review WebP 512×512 под `assets/batches/B13/v1/`, вне `app/public`. Вести provenance, параметры композиции, размеры, фактические SHA-256 и `SHA256SUMS`.
3. Проверить точное количество раздельных объектов и отсутствие обрезки/касания. Выполнить Browser QA при 160 CSS px с DPR 2/3/4; сохранить скриншоты и ограничения.
4. Документировать оценку анимации остальных числительных отдельно. Новые анимации B13 не создавать.
5. Собрать inline gallery, QA, отчёт и полный CI по candidate HEAD. Review package перечисляет девять точных SHA и immutable baseline 132/18.
6. Получить технический Review и отдельное SHA-bound решение владельца, зарегистрировать их и выполнить штатный import с повторной проверкой идемпотентности.

## Gate и ограничения

- Все девять файлов должны совпадать с manifest и SHA256SUMS, иметь точное число яблок и сохранять стиль approved reference. После импорта production-копии совпадают с одобренными SHA.
- После owner approval ожидаемый production manifest — 141 approved / 9 planned; прежние 132 approved rows неизменны.
- Сохранить static и animation SHA `ew-0133`; не редактировать запись/файл его пилота.
- Не активировать B14 до независимого post-import Review ChatGPT ACCEPT.
- PR #2 оставить draft. Не выполнять merge, release, deploy или Telegram publication.
