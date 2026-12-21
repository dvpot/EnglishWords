# План развития

## Текущее состояние

| Задание | Статус | Следующий gate |
| --- | --- | --- |
| Task 001 — Serverless foundation | Завершено и объединено | Нет |
| Task 002 — каталог и статические иллюстрации | Завершено и объединено; 150/150 карточек и assets приняты, B14 Review ACCEPT 9/9 | Нет |
| Task 003 — Telegram Bot, Serverless API, SQLite и прогресс | Завершено и объединено (локальный scope) | Production QA отдельно |
| Task 004 — учебные режимы и анимации | Активно; 004A реализован на `task/004-learning-modes` | Первый промежуточный Review A и план B/C; затем реализация B–D |
| Task 005 — staging и реальные Telegram-клиенты | Ожидает подтверждения Bot/App ID и staging-плана | Отдельное разрешение на внешний QA; deployment не входит в текущую работу |

Task 002 объединён в `main` коммитом `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Итоговый B14 post-import Review — ACCEPT 9/9 на import HEAD `075b1e635ea6616801106b319cd6d914631989af`, [PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814). Полный scope и критерии зафиксированы в [отчёте закрытия](../codex/reports/002-final-closure.md).

## Task 003 — закрыт

Task 003 закрыт в локальном scope и PR #3 merged (`77701e3a230bf45bde86fdf2e4ff5a85dfae844f`). Production privacy, account-switch и реальный Telegram QA остаются gates.

Критические свойства хранения:

- Идентичность берётся только из проверенного Serverless `ctx.initData.user.id`.
- Revision `0` разрешает только первую запись в текущем generation. Повторные rating применяются через условный single-statement SQLite UPSERT с generation/revision compare-and-swap.
- Новая очистка требует наблюдавшийся `expectedGeneration`; UI сохраняет исходное значение pending операции отдельно от меняющегося `currentGeneration`. После потери ответа, reload или CLEANUP_PENDING cleanup-only retry использует исходный token, не делает bump и удаляет только `generation < current`. Новые строки активного поколения переживают retry даже если их записали с другого устройства.
- Cleanup после сбоя возвращает `CLEANUP_PENDING`; устойчивый клиентский marker восстанавливает cleanup-only retry после reload. Если сервер ещё не подтвердил bump, marker сохраняется и не перепривязывается к текущему поколению.
- `progress_generations` бессрочно хранит технический Telegram numeric ID/generation; endpoint hard-delete отсутствует. UI и `/help` раскрывают, что очистка карточек/оценок не удаляет все связанные персональные данные. См. [privacy notice](PRIVACY.md).
- Browser-only режим сохраняет прогресс в origin/profile-scoped localStorage без Telegram ID и синхронизации. Он рассчитан на одну активную вкладку: составной read-modify-write не имеет cross-tab CAS, поэтому параллельные вкладки могут перезаписать изменения друг друга. Переключения на browser-only после ошибки доступного Serverless endpoint нет.

## Актуальная контрольная точка — Task 004

Task 004 активирован владельцем в ветке `task/004-learning-modes`; scope задан [активным заданием](../codex/tasks/004-learning-modes.md).

### 004A — учебные режимы

Реализованы EN→RU, RU→EN, выбор ответа, аудирование при доступном голосе en-US и сводка из существующих SRS-счётчиков. SRS first-due/new queue и Task 003 API/storage не менялись. Результат выбора отделён от самооценки; только явная оценка вызывает существующий `saveReview`. До ответа скрыты illustration, alt/ARIA-текст, русская озвучка и другие значения, способные раскрыть ответ. Полное состояние и Review критерии — в [отчёте 004A](../codex/reports/004a-learning-modes-checkpoint.md).

### 004B/004C — animation runtime и Animated WebP

Технический план зафиксирован в [плане B/C](../codex/tasks/004b-004c-animation-plan.md). Для SVG сохранить exact SHA и poster bindings: `ew-0040` — 400 ms delay, 1000 ms transition, 1000 ms terminal hold, one-shot; `ew-0133` — 400 ms delay, 1200 ms transition, 1200 ms terminal hold, one-shot. Для B11 `fast/slow` сохранить q82, native 512/768/1024 px без upscale, exact 400/500/600/1400 ms frame timing, one-shot и утверждённые статические posters; импорт только после SHA-bound Review. Static assets `assets-v1` и его validator остаются независимыми.

### 004D — mobile-first QA

После runtime проверить 320×568, 360×640, 390×844, 430×932, landscape, DPR 1–4, темы, safe areas, viewport/keyboard, reduced motion, slow/error media, быстрые смены карточки и отсутствие ответа в изображении/аудио/alt/ARIA. Chromium results не равны реальному Telegram WebView QA.

Remote migration, `tgcloud push`, `tgcloud run`, webhook changes, Release, Deploy и Telegram publication выполняются только после отдельного разрешения владельца.
