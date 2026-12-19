# Решение владельца — утверждение B03

Дата: 15.12.2026 UTC. Время регистрации: 2026-12-15T17:48:03Z (UTC, не точное время исходного сообщения).

Дословное решение владельца в чате:

> Утверждаю все девять изображений партии B03 согласно независимому Review. Зафиксируй решение в GitHub, продолжай проект по установленному плану и предоставь короткое задание для чата Codex.

Решение относится к девяти конкретным WebP из [независимого Review B03](../../codex/reviews/002-b03-review.md) на head c14f2f303b248949f6100e53cfac993628a3fd79. Перед регистрацией проверено совпадение всех 27 активных source/master/WebP Git blobs между проверенным head и 2e053c396179c870d0221c71444dd891239eb49c. SHA-256 и размеры WebP подтверждены независимым Review; сверены его таблица и manifest. Исправление batchName и размеров в manifest не меняло графические файлы.

| ID | Лемма | SHA-256 WebP |
| --- | --- | --- |
| ew-0021 | water | `71a0b64b1282bda7588f6d1bf57c86668223a06a30fb3d8ceab794dfa87c625a` |
| ew-0022 | bread | `69078f89cea9a44e3eaf2626e0578c05398893fd769ddf920f10a98844b8180b` |
| ew-0023 | milk | `a93f0e302fd53fd5d978626a521372b63a5823f8b8423dd563f2900ef4aae504` |
| ew-0024 | egg | `d310fd380dfd2b504576e215fe3386f1e0570f46042633ea94d26217c551da4a` |
| ew-0026 | banana | `ced9c619fac31a3220dc1c6d1c8413b638f7ffec5182c9958d7b020aef72ed0e` |
| ew-0027 | rice | `8cb6b6d2c47abec820f771265c64b71f5bf0bdcd234678bb3f794e7f0b7b234a` |
| ew-0028 | meat | `e8aaaafb4287f0c8d81122dd840112b24dab15ca5919b9ee651308ab37c07635` |
| ew-0029 | fish | `e88f93aa69115bd85c78f97bd60b07dfb76b6fc96560144227632b6114bbca55` |
| ew-0030 | soup | `123270cbc768500ff722ef80e0f349acc761ccb1743664c2450364fd9be70d44` |

Все ownerReview approved, привязаны к конкретному пути и SHA; independentReview accepted сохраняется. Новое утверждение требуется при изменении файлов. На момент регистрации решения импорт ещё не выполнялся; production manifest содержал 28 approved / 122 planned.

План исполнения решения: выполнить `npm run assets:batch:import -- --batch B03 --revision 1 --ids ew-0021,ew-0022,ew-0023,ew-0024,ew-0026,ew-0027,ew-0028,ew-0029,ew-0030 --dry-run`, затем ту же команду без --dry-run и повторный импорт для проверки идемпотентности. Проверить 37 approved / 113 planned, девять новых public WebP и сохранность 28 предыдущих. В той же итерации выполнить P03 по независимому Review B03: проверку структуры реальных кандидатов до approval, регрессии неправильной категории и отсутствующих размеров, включение в npm run check; изучить единичную нестабильность Browser QA по логам без безусловных retry и ослабления assertions. Выполнить npm run check, validate:release (ожидаемый отказ по 113 planned), git diff --check, CI, отчёт и запрос ChatGPT Review. B04 после приёмки импорта B03 и P03. Не merge/release/deploy.

## Фактическое исполнение — 16.12.2026

Dry-run проверил все девять утверждённых SHA; импорт добавил `ew-0021`, `ew-0022`, `ew-0023`, `ew-0024`, `ew-0026`, `ew-0027`, `ew-0028`, `ew-0029` и `ew-0030`. Повторный импорт вернул все девять как `alreadyImported`. Production manifest: 37 approved / 113 planned; прежние 28 публичных изображений не изменены.

P03 реализован в существующем importer и автоматических проверках реальных batch manifest до approval. Preflight принимает pending independent review и owner review, проверяет production plan, provenance, пути, размеры, SHA-256 и Chromium-декодирование; сам импорт по-прежнему требует принятого independent review и SHA-bound owner approval. Регрессии неправильной категории и отсутствующих WebP-размеров отклоняются. Полный локальный `npm run check` прошёл (88/88 тестов); GitHub Actions [push CI #99](https://github.com/dvpot/EnglishWords/actions/runs/49618673873) и [PR CI #100](https://github.com/dvpot/EnglishWords/actions/runs/49618688078) прошли на Node.js 26.15.0. [Запрос независимого ChatGPT Review](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7746031829) зафиксирован в PR #2 и ожидает результата. B04 — после приёмки импорта B03 и P03. Merge, release и публикация в Telegram не выполнялись.
