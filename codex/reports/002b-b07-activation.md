# Активация B07 — nature-animals

Дата: 17.12.2026 UTC. Ветка: `task/002-content-production`, PR #2 draft.

## Предпосылка

B06 v2 завершена на PR head `728051763b85a97dcac142bcb6e280f94c7a04b6`. Post-import Review принял состояние: все десять production WebP повторно хэшированы, их SHA-256 и размеры совпали с решением владельца, прежние 56 approved-строк и animation entries сохранены. Push CI #214 / run 50104596555 и PR CI #215 / run 50104614584 успешны; 105/105 тестов, content validation 150/150, Browser QA 10 checks / 126 mobile samples. Подробности: [Review B06 v2](../reviews/002b-b06-v2-import-review.md) и [отчёт импорта](002b-b06-v2-import.md).

## Задание

Активировано [Task 002B-B07 — nature-animals](../tasks/002b-b07-nature-animals.md) коммитом `f94d7ff8b5deacf2f16ae03d3174d5515aabd817`.

Состав: `ew-0061`, `ew-0062`, `ew-0063`, `ew-0064`, `ew-0065`, `ew-0066`, `ew-0068`, `ew-0069`, `ew-0070`. Задание закрепляет исходные briefs из starter-v1, production-ready visual/style требования, mobile QA, отдельную оценку анимаций для каждого ID и прямые ссылки на реальные WebP/preview. Для двух приоритетных природных понятий rain и snow Codex должен оценить краткие отдельные сцены. Статические SHA требуют отдельного решения владельца; animation candidates идут на отдельный delegated ChatGPT Review.

Текущий production manifest остаётся 66 approved / 84 planned; B07-файлы ещё не созданы и не импортированы. PR #2 остаётся open/draft. Merge, release, deploy и публикация в Telegram не выполнялись.