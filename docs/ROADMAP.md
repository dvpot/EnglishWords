# План развития

1. **Task 001 — завершён.** Фундамент Telegram Serverless, PR #1 объединён в main (4d507c6bce5b8cd93a6b0cce0f3d032ea6381602).
2. **Task 002 — активен.** Task 002A принят: 150 карточек, 150 IPA и атрибуция CMUdict. Visual Style v1 и восемь эталонов утверждены; P01–P03 и B01–B05 приняты. В рабочей ветке 56 approved / 94 planned; B06 v1 визуально не принята и не импортируется. Task 002C-A технически принят независимым Review v3; решение владельца по анимациям зафиксировано в [ANIMATION_OWNER_DECISION.md](content/ANIMATION_OWNER_DECISION.md). Активен [Task 002C-B](../codex/tasks/002c-b-approved-asset-supplements.md): кандидатные дополнения только для ew-0040 и ew-0133, без изменения их статических SHA. Каждый ресурс требует отдельного Review и SHA-bound approval до импорта. После B — B06 v2, затем B07–B14. Финальный критерий — 150/150 статических ресурсов, согласованный динамический набор, валидные manifest, успешная release-сборка и проверка payload. Публикация только по отдельному разрешению владельца.
3. **Task 003 — ожидает.** Telegram bot /start, адаптер платформы, проверенные endpoints, SQLite, согласованность прогресса, сброс и удаление данных.
4. **Task 004 — ожидает.** Режимы обучения, тематические и смешанные занятия, повторение, прогресс, SRS. Напоминания только по отдельному продуктовому решению.
5. **Task 005 — ожидает.** Staging, QA на устройствах, проверка App ID, воспроизводимое развёртывание и откат. Публикация только после всех критериев и разрешения владельца.

## Контрольная точка (16.12.2026 UTC)
- Пилот, B01–B05 и P01–P03 приняты; 56 approved / 94 planned.
- B06 v1: техническая часть успешна, визуальная не принята ([Review](../codex/reviews/002-b06-review.md)); не утверждать и не импортировать. B06 v2 ожидает завершения ретроспективного этапа 002C-B.
- Активен [002C-A](../codex/tasks/002c-animated-content.md), Codex: девять пилотных кандидатов, аудит 56 approved, оценка B06, сравнение технологий и мобильный QA, CI и независимый Review.
- [Стратегия](content/ANIMATION_STRATEGY.md) и [скрининг 150 ID](content/ANIMATION_CANDIDATES.md) сохранены; autoplay с паузой и DPR 2/3/4, сравнение 512/768/1024. Новые анимации пока не приняты; не менять утверждённые статические SHA.
- После приёмки пилота — 002C-B, затем B06 v2, B07–B14. PR #2 draft, release gate закрыт, без публикации.

## Контрольная точка (17.12.2026)
- Исходный аудит 56 approved и первая версия испытаний сохранены в [отчёте v1](../assets/animation-pilot/v1/REPORT_002C-A.md). По независимому Review R1–R5 подготовлены [исправленная revision v2, сравнительные измерения и мобильные артефакты](../assets/animation-pilot/v2/REPORT_002C-A-R1-R5.md); сценарный v2 QA прошёл 14 групп, 15 viewport samples и 9 DPR/размер samples. Утверждённые SHA и production manifest не менялись.
- Полный локальный `npm run check` прошёл: 102/102 теста, content validation 150/150, animation validators v1/v2, baseline 82/82, draft build и browser QA v1/v2. Первый CI после исправления QA выявил гонку смены формата при загрузке постера; добавлен сценарий с задержкой 1 500 мс, гонка исправлена. CI успешен на `1ea427ab27aafd7a4e999c5af3d0853d6bcba2a1`: [push run #155](https://github.com/dvpot/EnglishWords/actions/runs/49900534971), [PR #2 run #156](https://github.com/dvpot/EnglishWords/actions/runs/49900549971). Следующий шаг — повторный независимый ChatGPT Review в PR #2. Локально доступен Node 24.24.0, проект закрепляет 26.15.0 в `.nvmrc`.
- 002C-A остаётся активным до Review и решения владельца. После выбора формата и параметров — 002C-B с отдельной приёмкой добавочных анимаций ранее утверждённых слов; затем B06 v2; затем B07–B14. Не менять утверждённые ресурсы, не активировать B06 v2 и не выполнять merge/release/deploy.

## Контрольная точка 17.12.2026 — независимый Review 002C-A завершён

- Review v2 принял R1–R4; повторный [Review v3](../codex/reviews/002c-a-review-v3.md) принял исправление R5 на точном HEAD `ab152afc758ee09a4e9fee1788b9fc5c5fb60430`. Проверены manifest durations [300, 350, 450, 1400] мс, CSS animation duration/offsets, границы 300/650/1100 мс с допуском ±5 мс, конечный кадр, Stop и Replay.
- CI на этом HEAD прошёл: [push #163](https://github.com/dvpot/EnglishWords/actions/runs/50007908683) и [PR #164](https://github.com/dvpot/EnglishWords/actions/runs/50007918214), Node.js 26.15.0. Логи подтверждают 102/102 теста, content validation 150/150, baseline/build checks и Browser QA v1/v2; v2 QA: 14 групп, 15 viewport samples, 9 DPR/размер samples, 0 неожиданных ошибок.
- Технический Review 002C-A завершён. Следующий шаг — решение владельца о формате, разрешениях и поведении воспроизведения по результатам пилота; после этого отдельно активировать 002C-B для выбранных дополнений. Каждая анимация требует отдельного SHA-bound Review/approval. 56 approved / 94 planned сохранены, кандидаты не импортированы, B06 v1 не импортируется. PR #2 draft; без merge/release/deploy.


## Контрольная точка 17.12.2026 — Task 002C-B активирован

- Владелец принял рекомендацию о форматах, DPR-разрешениях и воспроизведении; точные параметры записаны в [решении](content/ANIMATION_OWNER_DECISION.md).
- 002C-A принят независимым Review v3. Активно [задание 002C-B](../codex/tasks/002c-b-approved-asset-supplements.md): подготовить кандидаты SVG-анимаций для ew-0040 clock и ew-0133 three; оставить ew-0050 foot без изменений до отдельного решения.
- Кандидаты остаются вне app/public и требуют отдельного Review и SHA-bound owner approval до импорта. Статические SHA, static gate и 56 approved / 94 planned не меняются. B06 v1 не импортировать.
- PR #2 остаётся draft; merge, release, deploy и публикация в Telegram не выполнялись.


## Контрольная точка 17.12.2026 — approval и import Task 002C-B

Владелец согласовал оба точных SVG SHA Task 002C-B после просмотра GIF-предпросмотров. Файлы импортированы побайтно в `app/public/assets/animations/`; статический manifest, 56 approved / 94 planned и gate неизменны. Отдельный `data/content/animations-v1.json` связывает ресурсы с постерами и решениями. Послеимпортная CI-проверка выполняется; следующий этап B06 v2 активируется только после её успеха. Runtime карточки ещё не подключён, Telegram WebView и реальные телефоны не тестировались. Merge/release/deploy не выполнялись.
