# Task 002B-B09 — действия

**Статус: активен; SHA-bound решение B09 принято и штатный импорт выполнен, ожидается post-import Review. Исполнитель: Codex.** Рабочая ветка `task/002-content-production`, PR #2 остаётся open/draft. Источник истины — GitHub.

## Текущая цель

Завершить B09 после импорта: проверить production bytes, manifest, сохранность прежних 90 approved rows, активные animation baselines и GitHub CI; затем оформить post-import Review на точном HEAD. Кандидаты подготовлены и прошли независимый Review; владелец утвердил все 14 точных SHA; официальный importer завершился для 14/14. Production manifest: 104 approved / 46 planned. Состав B09 — `ew-0086`, `ew-0088`–`ew-0100`; `ew-0087 drink` уже был approved и в B09 не входит.

## Уже выполнено

1. Подготовлены отдельные оригинальные статические WebP, PNG и masters; выполнены визуальная проверка, проверка формата, размеров, фона, metadata и мобильных размеров. Пакет Review содержит inline previews и SHA.
2. Полезность движения оценена отдельно от статики. Старые прототипы `ew-0089 walk` и `ew-0093 open` переведены в superseded; новые анимации B09 не создавались.
3. Независимый Review принял 14/14 по точным SHA. Владелец утвердил B09 v1 целиком по SHA из Review; решение записано в `docs/content/B09_OWNER_DECISION.md` и batch manifest.
4. Официальный importer: dry-run и импорт прошли для 14/14. Файлы добавлены в `app/public/assets/vocabulary/`, а три активные static-manifest baselines синхронизированы с production manifest SHA.

## Оставшиеся действия

1. Сверить GitHub branch/PR #2 и зафиксировать подготовленный import diff без перезаписи чужих изменений.
2. Запустить и проверить Push CI и PR CI на точном импортном HEAD. Не заявлять об успешной проверке до фактического завершения workflow.
3. После CI получить все 14 production WebP с GitHub и повторно проверить SHA-256, размеры и декодирование против решения владельца, batch manifest и production manifest. Подтвердить, что предыдущие 90 approved строк и бинарные файлы не изменились.
4. Сохранить результат в `codex/reviews/002b-b09-import-review.md`, обновить галерею/отчёт, AGENTS, WORKFLOW, ROADMAP и production plan. Не активировать следующую статическую партию до закрытия post-import Review.
5. Не выполнять merge, release, deploy или публикацию в Telegram.

## Критерии завершения

- GitHub CI успешно прошёл на точном import HEAD.
- 14/14 байтов production WebP совпадают с owner-approved SHA и manifest; все файлы декодируются.
- 90 ранее approved строк и их production assets не изменены; counts — 104 approved / 46 planned; активные animation baselines используют SHA manifest `0ce0bbb24a31e9a00fef6def462df62b58da563f4f801fab4195764813b41e23` и counts 104/46.
- Post-import Review содержит фактический HEAD, ссылки на CI, проверенные SHA/размеры и итог ACCEPT либо конкретные блокеры.
- PR #2 остаётся open/draft; без merge, release, deploy и Telegram publication.
