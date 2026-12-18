# Task 002B-B12 — цвета

**Статус: импорт B12 v1 завершён; ожидается независимый post-import Review ChatGPT.** Владелец утвердил 9/9 WebP по точным SHA из Review на HEAD `0598cc37f513398e4cd402945c9734a5217f8565`; решение записано в [B12_OWNER_DECISION.md](../../docs/content/B12_OWNER_DECISION.md). Штатный importer добавил 9/9; production manifest — 132 approved / 18 planned. Полный локальный `npm run check` прошёл (105/105 тестов), Push CI [#312](https://github.com/dvpot/EnglishWords/actions/runs/50375503832) и PR CI [#313](https://github.com/dvpot/EnglishWords/actions/runs/50375521683) успешны на import HEAD `f74accfcc52f50768e02f0447dda85bd03fc83dc`. Пакет Review: [отчёт импорта B12](../reports/002b-b12-import.md). B13 не активировать до завершения Review. PR #2 open/draft; merge/release/deploy и Telegram publication не выполнялись.

## Цель

Создать девять статических WebP для `ew-0122`–`ew-0130` по [brief B12](../../docs/content/B12_COLORS.md). `ew-0121 red` уже утверждён и является неизменяемым эталоном палитры. Не менять каталог, IPA, examples, ранее утверждённые изображения, production manifest или runtime.

## До начала

1. Сверить актуальные `main`, PR #2, ветку и HEAD; прочитать `AGENTS.md`, `WORKFLOW`, `ROADMAP`, архитектуру, правила migration/Serverless и инструкции обработки контента.
2. Подтвердить machine production plan: ровно девять ID B12, их lemmas, значения, примеры и visual briefs совпадают с brief. Повторно подтвердить SHA утверждённого `ew-0121 red`.
3. Прочитать Visual Style v1, content pipeline, prompts, attribution и animation candidate map. Цвета в плане анимаций помечены static-only.

## Выполнение

1. Создать по одному оригинальному квадратному изображению на каждый ID встроенным генератором проекта. Все шары должны иметь одинаковую геометрию и постановку; цвет остаётся единственным смысловым отличием.
2. Обработать source PNG в master PNG 1024×1024 и review WebP 512×512 через существующий pipeline. Сохранить отдельные файлы, prompts, output IDs, provenance, manifest, SHA и QA в `assets/batches/B12/v1/`, вне `app/public`.
3. Сверить каждый цвет с каталогом и `ew-0121 red` в общей палитре. Отдельно оценить пары blue/purple, pink/red, orange/yellow, black/brown и white/background при 160 CSS px и DPR 2/3/4. Если целевой цвет или силуэт неразличимы, исправить кандидат до Review.
4. Не создавать анимации: B12 относится к static-only цветам. Не менять `ew-0121`, B01–B11 или ранее утверждённые SHA.
5. Подготовить русскоязычный Review-пакет с inline preview каждого WebP, сравнительной палитрой, provenance и прямыми ссылками. Запустить `npm run check`, B12 static/mobile QA и GitHub Push/PR CI; точно записать фактические результаты и ограничения устройств/Telegram WebView.
6. Передать девять точных SHA на независимый Review. Не менять production manifest и не импортировать до отдельного решения владельца по точным SHA. После approval выполнить официальный importer, повторную idempotency проверку, CI и post-import Review.

## Критерии готовности кандидатов

- 9/9 WebP уникальны, декодируются, имеют provenance, точный SHA и соблюдают ограничения размера и фона.
- Объекты образуют одинаковую серию с красным эталоном `ew-0121`; целевые цвета различимы при малом размере, включая перечисленные сложные пары.
- `data/content/assets-v1.json`, каталог, IPA, examples, `ew-0121` и ранее утверждённые файлы не менялись.
- Review и CI относятся к одному точному candidate HEAD; все девять отдельных файлов можно открыть из Review-пакета.
- Кандидаты остаются вне production до SHA-bound решения владельца.

## Ограничения

Не выполнять merge, release, deploy, force-push или Telegram publication. Не импортировать неодобренные SHA. Не создавать новые анимации для цветов.
