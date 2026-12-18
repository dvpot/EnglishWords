# Task 002B-B11 — качества и движение

**Статус: завершено. Static post-import Review ACCEPT 4/4; Push/PR CI успешны. Animation Review ACCEPT 2/2; Animated WebP отложены до отдельной поддержки production формата.** Ветка `task/002-content-production`, PR #2 open/draft. Источник истины — GitHub.

## Цель

Подготовить четыре статических кандидата B11 `ew-0117`–`ew-0120` по [brief B11](../../docs/content/B11_QUALITIES.md), а также отдельные анимационные кандидаты для `fast` и `slow`, где движение передаёт смысл лучше статики. Не менять каталог, IPA, examples, production manifest, B01–B10 approved assets, их SHA и runtime-контракт.

## До начала

1. Сверить актуальные main, PR #2, task branch и текущий head; прочитать AGENTS.md, WORKFLOW, ROADMAP, ARCHITECTURE, DATA_MIGRATION, TELEGRAM_SERVERLESS, CONTENT_STRATEGY, IMAGE_STYLE_GUIDE, CONTENT_PIPELINE, REFERENCE_PROMPTS, pronunciation attribution и ANIMATION_OWNER_DECISION.
2. Подтвердить machine production plan: только четыре ID B11; проверить их lemmas, русские значения, примеры и visual briefs в starter-v1. Подтвердить, что B10 import HEAD и прежние production baselines не изменились.
3. Проверить доступные инструменты генерации и объявленные версии. Записывать фактические provenance; не подменять ImageGen программной графикой или внешними стоками.

## Выполнение

1. Создать четыре самостоятельных static source assets `ew-0117`–`ew-0120` в принятом стиле. Обязательно согласовать пары `full/empty` и `fast/slow` по точным briefs; сохранить утверждённую трактовку и читаемость в малом размере.
2. Подготовить Static WebP 512×512 через существующий pipeline, source/master/review files, полный prompt/output provenance, batch manifest, SHA-256 и QA под `assets/batches/B11/v1/`, вне `app/public`.
3. Для fast/slow подготовить motion candidates на основе соответствующих posters. Использовать существующие SVG/Animated WebP варианты и validated manifests. Не менять poster SHA. Не создавать motion для full/empty.
4. Проверить статические файлы и анимации по brief, форматам, pixel decode, безопасности, SHA, бюджету, mobile/DPR и парным композициям. Просмотреть каждый отдельный static file и само движение; приложить воспроизводимые QA-артефакты и прямые ссылки.
5. Вести отдельные decisions для каждой статики и каждого motion-кандидата. Статика ожидает SHA-bound owner approval после независимого Review. Animation Review/approval выполняет ChatGPT в пределах делегирования владельца; изменения за границами существующего решения остаются pending.
6. Обновить Review gallery, batch manifests и отчёт; выполнить `npm run check`, партийный static/mobile QA, animation validators/QA и GitHub Push/PR CI на точном HEAD. Честно указать, что локально запускалось, что проверено CI, реальные устройства и Telegram WebView.
7. После candidate Review не импортировать статику до owner decision. Motion импортировать только после независимого Review ACCEPT и прохождения существующего import gate. Не затрагивать другие batch IDs.

## Критерии готовности кандидатов

- 4/4 статики имеют уникальные source/master/review WebP, provenance, SHA и inline Review.
- Full/empty отличаются содержимым одного и того же стакана; fast/slow сохраняют каталоговые сцены по отдельности.
- 2 motion candidates показывают фактическое движение fast/slow, статический fallback и все QA состояния; если движение неясно или противоречит сцене, motion остаётся отсутствующим с документированной причиной.
- B10 и ранее утверждённые production bytes, rows, poster SHA и baselines сохранены.
- CI успешен на точном candidate HEAD; отчёт и следующий gate зафиксированы в GitHub.

## Ограничения

Не выполнять merge, release, deploy, Telegram publication, force-push или редактирование утверждённых предыдущих файлов. Не просить владельца повторно утверждать действия, уже охваченные решением по анимациям; при выходе за его границы зафиксировать точную причину и оставить такие кандидаты pending.

## Текущий статус

Кандидаты и QA-пакет сохранены в [B11 Review](../../docs/content/B11_REVIEW.md). Static Review ACCEPT 4/4 и делегированный motion Review ACCEPT 2/2 записаны раздельно в [static Review](../reviews/002b-b11-static-review.md) и [animation Review](../reviews/002b-b11-animation-review.md). Все четыре статики утверждены по SHA, импортированы и приняты post-import Review. Push/PR CI успешны на import HEAD `aaeafdb87b2d7c346dd973810b3e33c2a3170287`; production manifest — 123 approved / 27 planned. Motion Review принят для fast/slow, но Animated WebP не импортированы: production animation schema/runtime поддерживают только SVG. `full/empty` motion не создавались; кандидаты остаются вне `app/public` до отдельного изменения формата и runtime. Проверки: [post-import Review](../reviews/002b-b11-import-review.md), [отчёт B11](../reports/002b-b11.md). Следующее активное задание — [B12 colors](002b-b12-colors.md). PR #2 остаётся draft.
