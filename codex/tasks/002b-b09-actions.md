# Task 002B-B09 — действия

**Статус: завершён; post-import Review ACCEPT 14/14 на точном HEAD `de0a5065c4ce3f1a47f60063954d92a4a19f075e`. Исполнитель: Codex.** Рабочая ветка `task/002-content-production`, PR #2 остаётся open/draft. Источник истины — GitHub.

## Результат

B09 полностью завершена после импорта: production bytes, manifest, сохранность прежних 90 approved rows, active animation baselines и GitHub CI проверены; post-import Review — ACCEPT 14/14. Кандидаты подготовлены и прошли независимый Review; владелец утвердил все 14 точных SHA; официальный importer завершился для 14/14. Production manifest: 104 approved / 46 planned. Состав B09 — `ew-0086`, `ew-0088`–`ew-0100`; `ew-0087 drink` уже был approved и в B09 не входит.

## Уже выполнено

1. Подготовлены отдельные оригинальные статические WebP, PNG и masters; выполнены визуальная проверка, проверка формата, размеров, фона, metadata и мобильных размеров. Пакет Review содержит inline previews и SHA.
2. Полезность движения оценена отдельно от статики. Старые прототипы `ew-0089 walk` и `ew-0093 open` переведены в superseded; новые анимации B09 не создавались.
3. Независимый Review принял 14/14 по точным SHA. Владелец утвердил B09 v1 целиком по SHA из Review; решение записано в `docs/content/B09_OWNER_DECISION.md` и batch manifest.
4. Официальный importer: dry-run и импорт прошли для 14/14. Файлы добавлены в `app/public/assets/vocabulary/`, а три активные static-manifest baselines синхронизированы с production manifest SHA.

## Выполненные действия

1. Сверены GitHub branch и PR #2; изменения записаны fast-forward коммитами без перезаписи чужой работы.
2. Push CI и PR CI завершились успешно на точном import HEAD; оба подтвердили 105/105 тестов и Browser QA на Chromium 160.
3. Production bytes, manifest и owner SHA сверены 14/14. Все 90 прежних approved строк и соответствующие файлы остались неизменными.
4. Результат сохранён в [post-import Review](../reviews/002b-b09-import-review.md), отчёте, галерее, AGENTS, WORKFLOW, ROADMAP и production plan. После принятия B09 активировано следующее задание B10.
5. Merge, release, deploy и публикация в Telegram не выполнялись.

## Критерии завершения (выполнены)

- GitHub CI успешно прошёл на точном import HEAD.
- 14/14 байтов production WebP совпадают с owner-approved SHA и manifest; все файлы декодируются.
- 90 ранее approved строк и их production assets не изменены; counts — 104 approved / 46 planned; все три active animation baselines используют SHA manifest `0ce0bbb24a31e9a00fef6def462df62b58da563f4f801fab4195764813b41e23`; два dev manifests показывают counts 104/46.
- Post-import Review содержит фактический HEAD, ссылки на CI, проверенные SHA/размеры и итог ACCEPT либо конкретные блокеры.
- PR #2 остаётся open/draft; merge, release, deploy и Telegram publication не выполнялись. Следующее задание — [B10 qualities](002b-b10-qualities.md).
