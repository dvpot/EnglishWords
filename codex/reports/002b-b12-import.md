# Отчёт импорта B12 v1 и пакет post-import Review

Дата: 18.12.2026 UTC. Ветка `task/002-content-production`; PR #2 остаётся open/draft.

## Решение владельца и импорт

Владелец утвердил все девять статических WebP B12 v1 по точным SHA-256 из Review-пакета на HEAD `0598cc37f513398e4cd402945c9734a5217f8565`. Запись решения с путями, полными SHA и размерами: [B12_OWNER_DECISION.md](../../docs/content/B12_OWNER_DECISION.md). Независимый candidate Review — ACCEPT 9/9 на `1920462ac71bcd20db1a82b2778716c11830b3bc`; проверенная таблица SHA доступна на owner-approval basis `0598cc37f513398e4cd402945c9734a5217f8565` в [Review-пакете](../../docs/content/B12_REVIEW.md) и [заключении](../reviews/002b-b12-static-review.md).

Штатный batch importer выполнен последовательно:

```sh
npm run assets:batch:import -- --batch B12 --revision 1 --ids ew-0122,ew-0123,ew-0124,ew-0125,ew-0126,ew-0127,ew-0128,ew-0129,ew-0130 --dry-run
npm run assets:batch:import -- --batch B12 --revision 1 --ids ew-0122,ew-0123,ew-0124,ew-0125,ew-0126,ew-0127,ew-0128,ew-0129,ew-0130
npm run assets:batch:import -- --batch B12 --revision 1 --ids ew-0122,ew-0123,ew-0124,ew-0125,ew-0126,ew-0127,ew-0128,ew-0129,ew-0130
```

Dry-run проверил 9/9. Первый import добавил 9/9; повтор распознал все 9 как `alreadyImported`, не перезаписав файлы.

| ID | Слово | SHA-256 | Байт | Candidate WebP | Production WebP |
| --- | --- | --- | ---: | --- | --- |
| ew-0122 | blue | `afff93d10c03598a0a0c708ed9280dc02d2e904e6cbac2daa513a7cb64c69ee0` | 5998 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0122.webp) | [production](../../app/public/assets/vocabulary/ew-0122.webp) |
| ew-0123 | green | `d352b2dd6b5e592204c28729d4ca8561301c9562ad31e1cd941183a95cd18afd` | 6014 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0123.webp) | [production](../../app/public/assets/vocabulary/ew-0123.webp) |
| ew-0124 | yellow | `4a89ade5deddf11e3f6f926a1ded871ef7dff9a6d3e868f9c5e0a3f5a4fb53a4` | 7532 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0124.webp) | [production](../../app/public/assets/vocabulary/ew-0124.webp) |
| ew-0125 | black | `88ea07ef173623a509015791ba35dc1a6ba2ce0bf5592a922e8c0a49a9796107` | 4948 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0125.webp) | [production](../../app/public/assets/vocabulary/ew-0125.webp) |
| ew-0126 | white | `116deacf40993e3a1bc57ed190d6841822a18c949af381ebd4596a7c5874e4f5` | 5500 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0126.webp) | [production](../../app/public/assets/vocabulary/ew-0126.webp) |
| ew-0127 | brown | `9688c7ac6a2245fed34661f8f2b73a9ec9847f20b29372c337338ed54e5e046b` | 5286 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0127.webp) | [production](../../app/public/assets/vocabulary/ew-0127.webp) |
| ew-0128 | pink | `34d8a914122f3961f38d87ba1f1a560ade3e18cc5815c85c71e87ddaff9c9d39` | 6178 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0128.webp) | [production](../../app/public/assets/vocabulary/ew-0128.webp) |
| ew-0129 | orange | `a6aebc90597ef30971152e353f21298bc4a0cdf3631ffc2e2ed006ac3c44341e` | 7142 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0129.webp) | [production](../../app/public/assets/vocabulary/ew-0129.webp) |
| ew-0130 | purple | `a526cec51008fd30c7daec4821379d3b2c395e855203ed29317db4a7e8ca7a5c` | 5664 | [candidate](../../assets/batches/B12/v1/review-webp/ew-0130.webp) | [production](../../app/public/assets/vocabulary/ew-0130.webp) |

Самостоятельная побайтная сверка подтвердила равенство candidate и production для 9/9. Сравнение production manifest с состоянием на pre-import HEAD `0598cc37f513398e4cd402945c9734a5217f8565` подтвердило сохранность всех прежних 123 approved строк и бинарных файлов. В `app/public/assets/vocabulary/` теперь 132 WebP; `data/content/assets-v1.json` содержит **132 approved / 18 planned**. Новый SHA production manifest: `94261ca5c9a8fb4e94cdcb7b22a5c6b15455c03480f178a167ad86240a3f1f89`; он синхронизирован с `data/content/animations-v1.json`, `assets/animation-pilot/v2/manifest.json` и `assets/animation-pilot/002c-b/v1/candidate-index.json`.

Импортный commit: [`f74accfcc52f50768e02f0447dda85bd03fc83dc`](https://github.com/dvpot/EnglishWords/commit/f74accfcc52f50768e02f0447dda85bd03fc83dc).

## Проверки

- Штатный importer: dry-run 9/9, import 9/9, повтор 9/9 `alreadyImported`.
- Фактические production SHA и байты: 9/9 совпадают с owner-approved кандидатами.
- Предыдущие approved записи и файлы: 123/123 сохранены.
- Локальный полный `npm run check`: успешно. `npm test` — 105/105; draft content validation — 150 карточек, 150 статических строк, 2 утверждённые анимации, 18 planned; validators animation pilot v1/v2 и candidate-import; legacy baseline 82/82 записей и 44/44 исторических blobs; draft payload валиден и воспроизводим (SHA-256 `faf6c6e18a56d2195fd6022170b00b8bf20682916a8d494ceffd02c7663673f3`); Browser QA успешен; pilot QA v1 — 9 assertions / 15 viewport samples / 9 resolution samples, v2 — 15 / 15 / 9; Task 002C-B browser QA — 10 checks / 126 mobile samples.
- Локальная среда: Node.js 24.24.0, npm 11.21.3, Playwright 1.66.0 / Chromium 160.0.8195.19. Репозиторий закрепляет Node.js 26.15.0; локальный полный `npm run check` успешно выполнен на доступной Node 24.24.0. Оба GitHub CI ниже использовали закреплённые Node.js 26.15.0 и Playwright Chromium 160.0.8195.19.
- Push CI [#312 / run 50375503832](https://github.com/dvpot/EnglishWords/actions/runs/50375503832) и PR CI [#313 / run 50375521683](https://github.com/dvpot/EnglishWords/actions/runs/50375521683) успешны на import HEAD. Логи обоих прогонов подтверждают 105/105 тестов, content validation, воспроизводимую draft-сборку/payload и Browser QA.
- `git diff --check` и `git diff --cached --check` перед фиксацией импорта — успешно.

## Пакет независимого post-import Review

Review относится к import HEAD `f74accfcc52f50768e02f0447dda85bd03fc83dc` и может опираться на следующие артефакты:

- [Галерея B12 и mobile/palette QA](../../docs/content/B12_REVIEW.md).
- [SHA-bound решение владельца](../../docs/content/B12_OWNER_DECISION.md).
- [Candidate static Review ACCEPT 9/9](../reviews/002b-b12-static-review.md).
- [Batch manifest, provenance и SHA declarations](../../assets/batches/B12/v1/manifest.json).
- [Production manifest](../../data/content/assets-v1.json) и фактические production-файлы из таблицы выше.
- [Push CI #312](https://github.com/dvpot/EnglishWords/actions/runs/50375503832) и [PR CI #313](https://github.com/dvpot/EnglishWords/actions/runs/50375521683).

Независимому ревьюеру следует подтвердить: (1) точные SHA и равенство bytes для всех девяти candidate/production пар; (2) соответствие owner decision, candidate Review и batch/production manifests; (3) ровно девять новых approved rows и сохранность предыдущих 123; (4) корректность синхронизированных static-manifest baselines и CI; (5) что каталог, IPA, examples, `ew-0121`, runtime и unrelated assets не менялись. Candidate review package показывает визуальные решения; статические WebP B12 не имеют анимационного продолжения.

## Ограничения и следующий gate

Мобильная матрица B12 моделировалась в headless Chromium; физические устройства и Telegram WebView не проверялись. `npm run validate:release` не запускался. B12 animations не создавались, анимированные файлы B11 остаются вне production. PR #2 остаётся open/draft. Merge, release, deploy и Telegram publication не выполнялись. **B13 не активирована и не должна активироваться до принятия независимого post-import Review B12.**


## Закрытие B12 — независимый post-import Review

После подготовки пакета владелец записал в PR #2 comment [7852097881](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7852097881): **ACCEPT 9/9**. Review ChatGPT проверил импортированные B12 пары и подтвердил сохранение 123 прежних approved rows, manifest 132 approved / 18 planned, соответствие статических SHA решению владельца и успешные Push/PR CI. Этим закрыт B12 gate; владелец отдельно разрешил активировать B13 Numbers. Анимации B12 не создавались.
