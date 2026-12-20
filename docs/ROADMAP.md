# План развития

## Текущее состояние

| Задание | Статус | Следующий gate |
| --- | --- | --- |
| Task 001 — Serverless foundation | Завершено и объединено | Нет |
| Task 002 — каталог и статические иллюстрации | Завершено и объединено; 150/150 карточек и assets приняты, B14 Review ACCEPT 9/9 | Нет |
| Task 003 — Telegram Bot, Serverless API, SQLite и прогресс | Завершено и объединено (локальный scope) | Production QA отдельно |
| Task 004 — учебные режимы и анимации | Активно | Подэтапы A–D, независимый Review |
| Task 005 — staging и реальные Telegram-клиенты | Ожидает подтверждения Bot/App ID и staging-плана | Отдельное разрешение на внешний QA; deployment не входит в текущую работу |

Task 002 объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Итоговый B14 post-import Review — ACCEPT 9/9 на import HEAD `075b1e635ea6616801106b319cd6d914631989af`, [PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814). Полный scope и критерии зафиксированы в [отчёте закрытия](../codex/reports/002-final-closure.md).

## Task 003

Активная спецификация: [Telegram Bot, Serverless API, SQLite и хранение прогресса](../codex/tasks/003-telegram-progress.md). PR #3 исправляет R1, R1-client, R2 и R3: delete с expectedGeneration и recovery-only cleanup, браузерное localStorage для browser-only режима и видимый privacy notice с точными границами удаления. После локального полного check и Push/PR CI PR возвращается на независимый Review ChatGPT. Личный Telegram Bot/App ID не проверялся; он требуется до удалённого QA, но не блокирует локальную разработку.

Критические свойства хранения:

- Идентичность берётся только из проверенного Serverless `ctx.initData.user.id`.
- Revision `0` разрешает только первую запись в текущем generation. Повторные rating применяются через условный single-statement SQLite UPSERT с generation/revision compare-and-swap.
- Новая очистка требует наблюдавшийся `expectedGeneration`; UI сохраняет исходное значение pending операции отдельно от меняющегося `currentGeneration`. После потери ответа, reload или CLEANUP_PENDING cleanup-only retry использует исходный token, не делает bump и удаляет только `generation < current`. Новые строки активного поколения переживают retry даже если их записали с другого устройства.
- Cleanup после сбоя возвращает `CLEANUP_PENDING`; устойчивый клиентский marker восстанавливает cleanup-only retry после reload. Если сервер ещё не подтвердил bump, marker сохраняется и не перепривязывается к текущему поколению.
- `progress_generations` бессрочно хранит технический Telegram numeric ID/generation; endpoint hard-delete отсутствует. UI и `/help` раскрывают, что очистка карточек/оценок не удаляет все связанные персональные данные. См. [privacy notice](PRIVACY.md).
- Browser-only режим сохраняет прогресс в origin/profile-scoped localStorage без Telegram ID и синхронизации. Он рассчитан на одну активную вкладку: составной read-modify-write не имеет cross-tab CAS, поэтому параллельные вкладки могут перезаписать изменения друг друга. Переключения на browser-only после ошибки доступного Serverless endpoint нет.

## Отдельные незавершённые animation gates

Task 003 сохраняет статические изображения и animation decision history. Motion реализация не включается в текущий scope:

1. **Runtime для принятых SVG.** `ew-0040 clock` и `ew-0133 three` импортированы в `app/public/assets/animations/` и описаны в `data/content/animations-v1.json`, но Mini App runtime их не потребляет. Нужны lifecycle controls, fallback, reduced-motion и browser/device QA.
2. **B11 Animated WebP `fast/slow`.** Motion Review принят, однако candidates остаются вне production. Для них отдельно потребуются format schema, validator, importer, runtime и визуальная приёмка.
3. **Telegram motion QA.** Проверки poster-first, Stop/Replay, скрытия Mini App, reduced-motion и webview нужны в отдельном animation задании и Task 005; не считать их результатом Task 003.

Подробности: [решение владельца по анимациям](content/ANIMATION_OWNER_DECISION.md), [стратегия](content/ANIMATION_STRATEGY.md), [Review B11](../codex/reviews/002b-b11-animation-review.md), [отчёт 002C-B](../codex/reports/002c-b-import.md).

Remote migration, `tgcloud push`, `tgcloud run`, Release, Deploy и Telegram publication выполняются только после отдельного разрешения владельца.


## Актуальная контрольная точка — Task 004

Task 003 закрыт в локальном scope, PR #3 merged (`77701e3a230bf45bde86fdf2e4ff5a85dfae844f`). Task 004 активирован владельцем, ветка `task/004-learning-modes`, спецификация `codex/tasks/004-learning-modes.md`. Учебные режимы и animation runtime входят в Task 004; Animated WebP import требует SHA-bound Review. Эта контрольная точка заменяет прежние статусы. Production privacy, account-switch и remote QA остаются gates; внешние действия требуют отдельного разрешения.
