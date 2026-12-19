# Task 002B-B10 — качества

**Статус: завершён после post-import Review ACCEPT 15/15 на точном HEAD `ca0825aab1cfd6f431f420e2991f414c9d046a2e`. Исполнитель: Codex.** Ветка `task/002-content-production`, PR #2 open/draft. Источник истины — GitHub.

## Цель

Подготовить 15 статических кандидатов B10 `ew-0102`–`ew-0116` по [brief B10](../../docs/content/B10_QUALITIES.md), не меняя каталог, production manifest, предыдущие approved assets или style decisions. Производство оставшихся иллюстраций ранее разрешено владельцем; импорт этой партии возможен только после независимого Review и отдельного SHA-bound решения владельца.

## Выполнение

1. Сверить актуальные main, PR #2, task branch, `AGENTS.md`, `WORKFLOW`, `ROADMAP`, `ARCHITECTURE`, `DATA_MIGRATION`, `TELEGRAM_SERVERLESS`, `CONTENT_STRATEGY`, `IMAGE_STYLE_GUIDE`, `CONTENT_PIPELINE`, `REFERENCE_PROMPTS`, attribution и animation policy. Проверить что production plan и machine projection задают именно 15 ID B10; исключить `ew-0101 big`, уже approved.
2. Создать отдельный оригинальный кандидат на каждый ID встроенным генератором с принятыми style references; не использовать внешние стоки, скриншоты, contact sheets как исходники, программную отрисовку или content других проектов.
3. Для каждого ID сохранить source PNG, master PNG 1024×1024 и review WebP 512×512, полный prompt/output provenance, manifest, QA и SHA-256 в `assets/batches/B10/v1/` вне `app/public`.
4. Выполнить технический QA по brief: формат/размеры, фон и допуск, sRGB, opacity, metadata, декодирование, уникальность, budget, SHA и DPR/mobile matrix. Просмотреть отдельными файлами все 15 кандидатов и обязательные парные композиции; повторить генерацию, если значение неоднозначно.
5. Оценить полезность движения отдельно от статики; записать статус и основание для всех 15 слов. Не создавать анимации без отдельного обоснования и не выводить её approval из static Review.
6. Подготовить русскоязычный Review пакет с inline preview и прямыми ссылками на каждый WebP; выполнить `npm run check`, партийные проверки и GitHub Push/PR CI на точном HEAD. Отчёт должен содержать фактические команды, CI, ограничения и итоговый diff.
7. Передать 15 конкретных SHA на независимый ChatGPT Review. Не менять production manifest и не импортировать до отдельного owner SHA approval. После решения — отдельный importer, CI и post-import Review.
8. Не выполнять merge, release, deploy или публикацию в Telegram.

## Критерии готовности кандидатов

- 15/15 уникальных изображений, фактические WebP SHA/размеры, provenance и QA присутствуют.
- Смысл `small/big` проверен с утверждённым `ew-0101`; пары из brief визуально согласованы и различимы на малом размере.
- Каталог, IPA, примеры, `assets-v1.json` и ранее утверждённые бинарные файлы не менялись.
- Review-пакет показывает сами изображения, содержит прямые ссылки и имеет точный candidate HEAD; CI успешен на этой ревизии.
- Статика остаётся вне production до SHA-bound решения владельца; PR #2 остаётся open/draft.


## Итог B10 (18.12.2026)

Все критерии выполнены. Владелец утвердил 15 точных WebP SHA; importer добавил 15/15 файлов и обновил только B10 production rows. Post-import Review ACCEPT 15/15 подтвердил побайтное совпадение кандидатов и production copies, manifest — 119 approved / 31 planned, прежние production rows не изменены. Push и PR CI на import HEAD успешны: 105/105 тестов, content validation 150/150. Подробности: [отчёт](../reports/002b-b10.md), [post-import Review](../reviews/002b-b10-import-review.md).

Следующее задание — [B11 qualities](002b-b11-qualities.md), brief: [B11_QUALITIES.md](../../docs/content/B11_QUALITIES.md). PR #2 остаётся open/draft; merge, release, deploy и публикация в Telegram не выполнялись.
