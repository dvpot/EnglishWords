# План развития

## Историческая контрольная точка (18.12.2026 UTC) — B12 импортирована, ожидался post-import Review

Владелец утвердил все девять статических WebP B12 v1 по точным SHA из Review на HEAD `0598cc37f513398e4cd402945c9734a5217f8565`. Решение записано в [B12_OWNER_DECISION.md](content/B12_OWNER_DECISION.md). Штатный importer добавил 9/9 файлов на import HEAD `f74accfcc52f50768e02f0447dda85bd03fc83dc`; прежние 123 approved rows и файлы сохранены, manifest — 132 approved / 18 planned. Полный локальный `npm run check` прошёл (105/105 тестов); Push CI [#312](https://github.com/dvpot/EnglishWords/actions/runs/50375503832) и PR CI [#313](https://github.com/dvpot/EnglishWords/actions/runs/50375521683) успешны. Следующий шаг — независимый post-import Review ChatGPT из [пакета доказательств](../codex/reports/002b-b12-import.md). B13 не активировать до его завершения. PR #2 остаётся draft; merge, release, deploy и публикация в Telegram не выполнялись.

## Историческая контрольная точка (19.12.2026 UTC) — B12 candidate Review принят

Девять static WebP `ew-0122`–`ew-0130` подготовлены вне `app/public`; независимый Review — ACCEPT 9/9 на candidate HEAD `1920462ac71bcd20db1a82b2778716c11830b3bc`. Push CI [#50366316326](https://github.com/dvpot/EnglishWords/actions/runs/50366316326) и PR CI [#50366332644](https://github.com/dvpot/EnglishWords/actions/runs/50366332644) успешны. Все 10 цветов, включая утверждённый red, и пять обязательных пар сравнены при 160 CSS px и DPR 2/3/4. Production manifest — 123 approved / 27 planned; SHA-bound решение владельца ожидается, импорт не выполнялся. B12 анимации не создавались. См. [Review gallery](content/B12_REVIEW.md), [owner decision](content/B12_OWNER_DECISION.md), [Review](../codex/reviews/002b-b12-static-review.md) и [отчёт](../codex/reports/002b-b12.md). PR #2 остаётся draft.

1. **Task 001 — завершён.** Фундамент Telegram Serverless, PR #1 объединён в main (`4d507c6bce5b8cd93a6b0cce0f3d032ea6381602`).
2. **Task 002 — активен; B14 position готова к независимому Review.** B13 импортирована и прошла post-import Review ACCEPT 9/9 на `4c83e5a95a7332932ee5a0683917198fc63473c4`; независимый результат и разрешение владельца активировать B14 зафиксированы в [PR #2 comment 7867294988](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7867294988) и [Review](../codex/reviews/002b-b13-import-review.md). Production manifest — 141 approved / 9 planned, прежние 132 approved строки неизменны. Девять static candidates B14, [галерея Review](content/B14_REVIEW.md), [анимационная оценка](content/B14_ANIMATION_ASSESSMENT.md), [отчёт](../codex/reports/002b-b14.md) и [задание](../codex/tasks/002b-b14-position.md) подготовлены; локальный `npm run check` прошёл, GitHub Push CI #332 и PR CI #333 успешны на Node 26.15.0 и commit `c76909c0bc6466e4d938ac89b0c9132a2ca58fc3`. `ew-0143 under` и `ew-0133 three` с их SHA сохранены. Следующий gate — независимый Review и отдельное решение владельца по точным SHA; B14 не импортирована. PR #2 open/draft, без merge/release/deploy и Telegram publication.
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


## Контрольная точка 17.12.2026 — Task 002C-B завершён

CI #192 (push) и #193 (PR) успешны на code HEAD `e33b866aa0fa764ff567cd85eb871e8d9e0b73bf`: 105/105 тестов, content validation — 150 записей, 150 статических ресурсов и 2 анимации; browser QA — 10 проверок, 126 мобильных samples. Подробности — [отчёт импорта](../codex/reports/002c-b-import.md). Движение можно посмотреть как GIF прямо в [README пилота](../assets/animation-pilot/002c-b/v1/README.md).

Следующее задание — B06 v2. B06 v1 остаётся отклонённой; исправить визуальные замечания по [Review](../codex/reviews/002-b06-review.md). 56 approved / 94 planned сохранено. Делегированное самостоятельное согласование относится к будущим анимационным кандидатам в границах решения владельца, не к статическим партиям.


## Активное задание: B06 v2
Подробная спецификация исполнителю: [codex/tasks/002b-b06-v2.md](../codex/tasks/002b-b06-v2.md). Задание исправляет все 10 замечаний независимого Review B06 v1; кандидаты остаются вне production до отдельного Review и SHA-bound решения владельца.


## Контрольная точка 17.12.2026 — Review B06 v2 принят

- Независимый Review ACCEPT для `ew-0051`–`ew-0060` на точном head `46d215e877677c87e78e18f848bbc242b6b69e02`; [решение и SHA-256](../codex/reviews/002b-b06-v2-review.md).
- SHA WebP независимо совпали с manifest и SHA256SUMS. Все десять образов читаются при 160 CSS px; CI push #204 и PR #205 успешны на проверенной ревизии.
- Отдельное решение владельца по десяти точным SHA ещё ожидается. Static manifest не менялся, B06 остаётся planned, импорта нет; 56 approved / 94 planned.
- Следующий исполнитель — Codex после owner approval: импорт B06 штатным pipeline, CI и post-import проверки. ChatGPT принимает импорт; B07 не запускать до этого. Без merge/release/deploy/Telegram публикации.


## Контрольная точка 17.12.2026 — импорт B06 v2

- Владелец утвердил B06 v2 целиком; точные SHA и время регистрации: [B06_OWNER_DECISION.md](content/B06_OWNER_DECISION.md).
- Все десять неизменённых WebP импортированы в production; статический manifest показывает 66 approved / 84 planned.
- Ожидаются успешный CI на импортном HEAD и post-import Review ChatGPT. B07 остаётся неактивной до приёмки B06.
- PR #2 draft; merge/release/deploy и публикация в Telegram не выполнялись.

## Контрольная точка 17.12.2026 — B06 принята, B07 активна

B06 v2 post-import Review принят на head `728051763b85a97dcac142bcb6e280f94c7a04b6`; точные бинарные хэши совпали с решением владельца, 56 прежних approved rows сохранены. Push CI #214 и PR CI #215 успешны, 105/105 тестов; manifest — 66 approved / 84 planned. Активное задание — [B07 nature-animals](../codex/tasks/002b-b07-nature-animals.md), активация записана в [отчёте](../codex/reports/002b-b07-activation.md). PR #2 draft; merge/release/deploy/публикация не выполнялись.


## Контрольная точка 17.12.2026 — B07 принята, B08 активна

B07 static Review и делегированное решение записаны в [пакете B07](../docs/content/B07_REVIEW.md) и [B07_OWNER_DECISION.md](../docs/content/B07_OWNER_DECISION.md). Все девять production WebP побайтно сверены; прежние 66 approved rows не изменились. Post-import Review — [ACCEPT](../codex/reviews/002b-b07-import-review.md). Исправленные Push CI [run 50134347958](https://github.com/dvpot/EnglishWords/actions/runs/50134347958) и PR CI [run 50134357210](https://github.com/dvpot/EnglishWords/actions/runs/50134357210) успешны. Production manifest: 75 approved / 75 planned. Активное задание — [B08 actions](../codex/tasks/002b-b08-actions.md). PR #2 draft; merge/release/deploy/Telegram публикации не выполнялись.

## Контрольная точка 18.12.2026 — B08 принята, B09 активна

B08 импортирована коммитом `d4163325dd145cfeffd173f8894763ed1ad511c6`; все 15 production WebP повторно получены из GitHub, SHA-256 и размеры совпали. Post-import Review — [ACCEPT 15/15](../codex/reviews/002b-b08-import-review.md) на ревизии `38db49c5b67fc0ec75bb21d7b5839def347d43b7`. Прежние 75 approved rows неизменны; manifest 90 approved / 60 planned; animation manifest baselines синхронизированы.

Push CI [#50231096134](https://github.com/dvpot/EnglishWords/actions/runs/50231096134) и PR CI [#50231105327](https://github.com/dvpot/EnglishWords/actions/runs/50231105327) успешны: 105/105 тестов, сборка payload и Browser QA. Устаревшие ожидания Browser QA для `ew-0074` заменены актуальными: production `give` остаётся статичным; активный v2 таймлайн тестируется на `ew-0149 up`.

Активное задание Codex — [B09 actions](../codex/tasks/002b-b09-actions.md), brief — [B09_ACTIONS.md](content/B09_ACTIONS.md), 14 static candidates. B08 SVG/GIF не импортированы. PR #2 остаётся draft; main, merge, release, deploy и публикация в Telegram не менялись.


## Историческая контрольная точка 18.12.2026 — B09 Review до owner approval и импорта

B09 подготовлена: 14 статических WebP `ew-0086`, `ew-0088`–`ew-0100`. Независимый Review ACCEPT 14/14; SHA-256 фактических WebP совпали 14/14. Production manifest остаётся 90 approved / 60 planned; все B09 статусы остаются planned, кандидатные ресурсы вне app/public. Владелец должен принять отдельное решение по точным SHA из [Review-пакета](content/B09_REVIEW.md); импорт не выполнен.

Предыдущие animation prototypes `ew-0089 walk` и `ew-0093 open` помечены superseded из-за несовпадения сцены с новой статикой. Новые animation assets B09 не создавались. Следующий шаг — решение владельца, штатный импорт и post-import Review; B10 не активировать до завершения этого цикла. PR #2 остаётся open/draft; merge/release/deploy/Telegram publication не выполнялись.


## Историческая контрольная точка — B11 принята, B12 активна (18.12.2026)

B11 принята: владелец утвердил четыре точных static SHA, официальный importer добавил `ew-0117`–`ew-0120`, post-import Review — ACCEPT 4/4. Сравнение production manifest с import parent подтвердило, что изменены только четыре строки B11; прежние 119 approved rows неизменны. Новый manifest: 123 approved / 27 planned, SHA-256 `886276b5ebff32236fc3dc5f68aa08b494a918e48d274e7a2270c4c9d53a3eba`. Отчёт и сверка: [B11 report](../codex/reports/002b-b11.md), [post-import Review](../codex/reviews/002b-b11-import-review.md).

Push CI [#50358017112](https://github.com/dvpot/EnglishWords/actions/runs/50358017112) и PR CI [#50358032643](https://github.com/dvpot/EnglishWords/actions/runs/50358032643) успешны на import HEAD `aaeafdb87b2d7c346dd973810b3e33c2a3170287`: 105/105 тестов, content/animation validation, payload и Browser QA. Следующее задание Codex — [B12 colors](../codex/tasks/002b-b12-colors.md), девять static-only слов `blue`, `green`, `yellow`, `black`, `white`, `brown`, `pink`, `orange`, `purple`; brief — [B12_COLORS.md](content/B12_COLORS.md). `ew-0121 red` — утверждённый неизменяемый цветовой образец.

B11 fast/slow Animated WebP и motion review не подключены к production: текущая production schema/runtime допускают SVG. Добавить Animated WebP можно отдельным техническим заданием с fail-closed валидацией и runtime QA; B11 motion candidates остаются вне `app/public`. PR #2 остаётся open/draft; merge, release, deploy и публикация в Telegram не выполнялись.


## Историческая контрольная точка (18.12.2026 UTC) — B12 принята, B13 Numbers активна

B12 post-import Review ACCEPT 9/9 и решение активировать B13 записаны в [PR #2 comment 7852097881](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7852097881). Визуальный Review B13 завершён ACCEPT 9/9 на HEAD `a844d3b86950bd56fc616b5f9f37d7cfa522d136`; технический Review и SHA-bound одобрение владельца были выполнены позже, см. текущую точку ниже.

## Историческая контрольная точка (19.12.2026 UTC) — B13 импортирована, ожидался post-import Review

B13-T01 устранён lifecycle-aware verifier и regression tests. Независимый технический Review принял 9/9 WebP на checked HEAD `f981a28b1be976423cc1ce786d603231c21fc0ea` ([comment 7866367124](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866367124)); владелец утвердил точные SHA ([comment 7866774977](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866774977)). Штатный dry-run и импорт прошли; повтор подтвердил идемпотентность 9/9. Production manifest: 141 approved / 9 planned. Прежние 132 approved rows, утверждённые ресурсы `ew-0133` и его SVG не менялись. Полный локальный `npm run check` прошёл: 112/112 тестов, content validation, browser/animation QA и legacy baseline 82/82. Push CI [#50487786236](https://github.com/dvpot/EnglishWords/actions/runs/50487786236) и PR CI [#50487794242](https://github.com/dvpot/EnglishWords/actions/runs/50487794242) успешны на import HEAD `530ae0286ca10528e2e1135cc72edbfd7206a2be`. Полные SHA/provenance и QA — в [B13 Review package](content/B13_REVIEW.md) и [отчёте](../codex/reports/002b-b13.md). Следующий gate — независимый post-import Review ChatGPT. B14 до ACCEPT не активировать. PR #2 open/draft; merge/release/deploy и Telegram publication не выполнять.
B13-T01 устранён lifecycle-aware verifier и regression tests. Независимый технический Review принял 9/9 WebP на checked HEAD `f981a28b1be976423cc1ce786d603231c21fc0ea` ([comment 7866367124](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866367124)); владелец утвердил точные SHA ([comment 7866774977](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866774977)). Штатный dry-run и импорт прошли; повтор подтвердил идемпотентность 9/9. Production manifest: 141 approved / 9 planned. Прежние 132 approved rows, утверждённые ресурсы `ew-0133` и его SVG не менялись. Полный локальный `npm run check` прошёл: 112/112 тестов, content validation, browser/animation QA и legacy baseline 82/82. Push CI [#50487786236](https://github.com/dvpot/EnglishWords/actions/runs/50487786236) и PR CI [#50487794242](https://github.com/dvpot/EnglishWords/actions/runs/50487794242) успешны на import HEAD `530ae0286ca10528e2e1135cc72edbfd7206a2be`. Полные SHA/provenance и QA — в [B13 Review package](content/B13_REVIEW.md) и [отчёте](../codex/reports/002b-b13.md). Post-import Review завершён ACCEPT 9/9; B14 активирована по разрешению владельца в comment 7867294988.

## Текущая контрольная точка (19.12.2026 UTC) — B14 position

B13 post-import Review завершён ACCEPT 9/9 на `4c83e5a95a7332932ee5a0683917198fc63473c4` ([Review](../codex/reviews/002b-b13-import-review.md)); владелец разрешил B14 в [PR #2 comment 7867294988](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7867294988). Девять кандидатов `ew-0141`, `ew-0142`, `ew-0144`–`ew-0150` подготовлены; `ew-0143 under` уже утверждён и не входит в batch. Production manifest — 141 approved / 9 planned. Локальный полный `npm run check` прошёл; GitHub Push CI #332 и PR CI #333 завершились успешно на Node 26.15.0 и commit `c76909c0bc6466e4d938ac89b0c9132a2ca58fc3`. Следующий gate — независимый visual/technical Review B14 и отдельное решение владельца по SHA. Без импорта, merge, release, deploy или Telegram publication.
