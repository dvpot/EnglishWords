# План развития

## Текущее состояние

| Задание | Статус | Следующий gate |
| --- | --- | --- |
| Task 001 — Serverless foundation | Завершено и объединено | Нет |
| Task 002 — каталог и статические иллюстрации | Завершено и объединено; 150/150 карточек и assets приняты, B14 Review ACCEPT 9/9 | Нет |
| Task 003 — Telegram Bot, Serverless API, SQLite и прогресс | Активно; SRS v1 утверждён, реализация ведётся в `task/003-telegram-progress` | Полный локальный check, Push/PR CI, затем независимый Review ChatGPT |
| Task 004 — дополнительные учебные режимы | Ожидает завершения Task 003 | Утвердить режимы поверх SRS v1; напоминания требуют отдельного решения |
| Task 005 — staging и реальные Telegram-клиенты | Ожидает подтверждения Bot/App ID и staging-плана | Отдельное разрешение на внешний QA; deployment не входит в текущую работу |

Task 002 объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Итоговый B14 post-import Review — ACCEPT 9/9 на import HEAD `075b1e635ea6616801106b319cd6d914631989af`, [PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814). Полный scope и критерии зафиксированы в [отчёте закрытия](../codex/reports/002-final-closure.md).

## Task 003

Активная спецификация: [Telegram Bot, Serverless API, SQLite и хранение прогресса](../codex/tasks/003-telegram-progress.md). Текущая реализация добавляет `/start`/`/help`, endpoints прогресса, ревизионную атомарную запись, SRS v1, сброс с generation protection и UI самооценки. Личный Telegram Bot/App ID не проверялся; он требуется до удалённого QA, но не блокирует локальную разработку.

Критические свойства хранения:

- Идентичность берётся только из проверенного Serverless `ctx.initData.user.id`.
- Revision `0` разрешает только первую запись в текущем generation. Повторные rating применяются через условный single-statement SQLite UPSERT с generation/revision compare-and-swap.
- Сброс сначала атомарно увеличивает per-user generation, затем удаляет строки предыдущих generations. Старые запросы fenced сразу после первого statement; уборка не стирает запись, принятую уже в новом generation.
- После удаления остаётся минимальная техническая строка `progress_generations` (Telegram numeric ID и generation) для защиты от ABA. В диалоге удаления это объясняется; окончательный privacy notice всё ещё должен пройти отдельную проверку перед публикацией.
- Browser-only режим не хранит прогресс. Не включать ранее предложенное локальное storage без отдельного утверждения владельца.

## Отдельные незавершённые animation gates

Task 003 сохраняет статические изображения и animation decision history. Motion реализация не включается в текущий scope:

1. **Runtime для принятых SVG.** `ew-0040 clock` и `ew-0133 three` импортированы в `app/public/assets/animations/` и описаны в `data/content/animations-v1.json`, но Mini App runtime их не потребляет. Нужны lifecycle controls, fallback, reduced-motion и browser/device QA.
2. **B11 Animated WebP `fast/slow`.** Motion Review принят, однако candidates остаются вне production. Для них отдельно потребуются format schema, validator, importer, runtime и визуальная приёмка.
3. **Telegram motion QA.** Проверки poster-first, Stop/Replay, скрытия Mini App, reduced-motion и webview нужны в отдельном animation задании и Task 005; не считать их результатом Task 003.

Подробности: [решение владельца по анимациям](content/ANIMATION_OWNER_DECISION.md), [стратегия](content/ANIMATION_STRATEGY.md), [Review B11](../codex/reviews/002b-b11-animation-review.md), [отчёт 002C-B](../codex/reports/002c-b-import.md).

Remote migration, `tgcloud push`, `tgcloud run`, Release, Deploy и Telegram publication выполняются только после отдельного разрешения владельца.
