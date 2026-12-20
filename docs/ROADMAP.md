# План развития

## Текущее состояние

| Задание | Статус | Следующий gate |
| --- | --- | --- |
| Task 001 — Serverless foundation | Завершено и объединено в main | Нет |
| Task 002 — редакционная проверка и статические иллюстрации | Производство принято: 150/150 IPA и 150/150 иллюстраций; итоговый B14 Review ACCEPT 9/9 | Итоговая приёмка обновлённого PR #2; Merge отдельно не выполняется без разрешения |
| Task 003 — Telegram Bot, Serverless API, SQLite и прогресс | Спецификация готова; задание не активировано | Отдельное решение владельца после итоговой приёмки Task 002 |
| Task 004 — учебные режимы и повторение | Ожидает Task 003 и продуктового уточнения | Принять правила занятий/SRS; напоминания — отдельное решение |
| Task 005 — staging и реальные Telegram-клиенты | Ожидает | Подтвердить App ID, окружение и план device QA |

## Закрытие Task 002

Все 150 учебных единиц имеют проверенную en-US IPA и источники. Production manifest содержит 150 approved / 0 planned. B14 post-import Review принят 9/9 на HEAD 075b1e635ea6616801106b319cd6d914631989af; решение зафиксировано в [PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814). Проверки и доказательства сведены в [отчёте закрытия](../codex/reports/002-final-closure.md).

PR #2 остаётся open. После локального полного <code>npm run check</code>, проверки локального payload и успешных Push/PR CI он представлен на итоговую приёмку ChatGPT. Эта готовность не означает Merge, Release, Deploy или Telegram publication.

## Отдельные незавершённые работы по анимации

Статические иллюстрации Task 002 завершены. Следующие motion задачи не входят в результат 150/150 и не активируются автоматически:

1. **Runtime для принятых SVG.** <code>ew-0040 clock</code> и <code>ew-0133 three</code> импортированы в <code>app/public/assets/animations/</code> и описаны в <code>data/content/animations-v1.json</code>; текущий Mini App манифест не потребляет. Нужны отдельное подключение, управление жизненным циклом, fallback и browser/device QA.
2. **B11 Animated WebP fast/slow.** Motion Review принял две сцены, но ресурсы остались в кандидатных материалах. Production manifest и validator поддерживают для текущих motion только allowlisted SVG; WebP не импортировать без отдельной схемы, валидатора, importer и runtime.
3. **Общие runtime-гейты.** Проверить poster-first, одну активную сцену, Stop/Replay, <code>prefers-reduced-motion</code>, скрытие/деактивацию Mini App, ошибку/задержку загрузки и отсутствие автоматического возобновления после явной остановки. Реальные Telegram WebView тесты относятся к Task 005.

Подробные решения и критерии: [решение владельца по анимациям](content/ANIMATION_OWNER_DECISION.md), [стратегия анимаций](content/ANIMATION_STRATEGY.md), [Review B11 Animated WebP](../codex/reviews/002b-b11-animation-review.md), [импорт 002C-B](../codex/reports/002c-b-import.md).

## Task 003

Подготовленная, но не активная спецификация: [Task 003 — Telegram Bot, Serverless API, SQLite и хранение прогресса](../codex/tasks/003-telegram-progress.md). Она опирается на текущую платформу Telegram Serverless и не разрешает запуск миграций, <code>tgcloud push</code>, <code>tgcloud run</code>, Release, Deploy или публикацию.


## Актуальная контрольная точка — Task 003

Task 002 завершён, PR #2 merged: `68f8987bc55afb69ad9b475723bb6d839cd4f3ed`. Task 003 активирован владельцем, SRS v1 утверждён. Рабочая ветка `task/003-telegram-progress`. Следовать `codex/tasks/003-telegram-progress.md` с поправками активации; прежние статусы считать историческими. Remote migration, release, deploy и публикация требуют отдельного разрешения.
