# B11 post-import Review — статические WebP ACCEPT 4/4

**Проверенный import HEAD:** `aaeafdb87b2d7c346dd973810b3e33c2a3170287`.
**Кандидатный Review HEAD:** `ac2c13eb991cdae6b504b9b0aa30a12cd527a012`.
**Ревьюер:** ChatGPT.

## Побайтная сверка

Проверены owner decision, batch manifest, production manifest и фактические файлы кандидатов/production. В каждом случае размеры и SHA-256 совпадают; production WebP побайтно равен утверждённому кандидату.

| ID | Lemma | SHA-256 | Bytes | Итог |
| --- | --- | --- | ---: | --- |
| ew-0117 | fast | `c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95` | 7804 | ACCEPT |
| ew-0118 | slow | `59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a` | 10496 | ACCEPT |
| ew-0119 | full | `aded5b19598cb5a8e8c65f20b8b319104b7f2cec02ea2e218934d60031cc2e0d` | 6374 | ACCEPT |
| ew-0120 | empty | `bc05d09ee568f97a966c1bd9151eb6a3a54c7621008f278f7a1a0f9b9a40bf24` | 5020 | ACCEPT |

## Граница изменений

- До импорта manifest содержал 119 approved / 31 planned; после — 123 / 27.
- Сравнение с import parent `b0ce70b8b309acda3c9068ebff23d58ee75ce051`: изменены только четыре строки B11; все прежние 119 approved rows и остальные 27 planned rows совпадают.
- SHA `data/content/assets-v1.json`: `886276b5ebff32236fc3dc5f68aa08b494a918e48d274e7a2270c4c9d53a3eba`. Хеш и счётчики синхронизированы с animation manifests.
- Старый dev-only пилотный постер `ew-0119 full` помечен как заменённый статический кандидат. Его исходные файлы и benchmark сохранены; production использует только утверждённый B11 WebP.
- Анимационные кандидаты fast/slow не импортированы. Текущая production schema допускает SVG; Animated WebP и runtime wiring остаются вне `app/public` до отдельного инженерного изменения.

## Проверки

- Штатный dry-run: 4/4 прошли; importer импортировал 4/4.
- Повторный import: 4/4 распознаны как уже импортированные, изменений нет.
- B11 static validator: 4/4 совпадений candidate/production bytes и SHA; пары проверены при 160 CSS px.
- B11 motion manifest validator: 6 вариантов и 8 кадров; static poster gate imported, motion gate remains not imported.
- Draft content validation: 150 карточек, 150 статических строк, 2 утверждённые SVG-анимации; 27 ресурсов planned.
- Animation-pilot validators v1/v2 и production animation candidate validator: успешно.
- Legacy baseline: 82/82 записей сохранены; 44/44 исторических image blobs остаются в Git history.
- Draft build и static payload check: успешно, payload воспроизводим, SHA-256 `3ebcf9815774b7095f9122ea422408d8754269b5de795b9a3a0551d30a0f75de`.
- Локальный `npm test`: 104/105. Единственный сбой — тест требует Playwright 1.66.0 + Chromium 160; локально доступен только временный Chromium 158. CI на закреплённых Node.js 26.15.0 / Chromium 160 выполняется отдельно.

**Вердикт по импорту статики: ACCEPT 4/4.** Push CI [run #50358017112](https://github.com/dvpot/EnglishWords/actions/runs/50358017112) и PR CI [run #50358032643](https://github.com/dvpot/EnglishWords/actions/runs/50358032643) успешны на точном import HEAD; каждый прогон выполнил 105/105 тестов, draft content validation, оба pilot validator, payload check и Browser QA. PR #2 остаётся open/draft; merge, release, deploy и публикация в Telegram не выполнялись.
