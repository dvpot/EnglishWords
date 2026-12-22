# Task 004 — финальная контрольная точка после B11 import

**Статус:** локальный scope Task 004 завершён; PR #4 остаётся открытым. B11 независимый Review принят, шесть вариантов импортированы и проверены. Этот отчёт не разрешает Merge, remote migration, `tgcloud push/run`, Release, Deploy или Telegram publication.

## B11 Review и импорт

- Независимый Review принял 23/23 SHA bindings ([comment 7940543018](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7940543018)). Авторитетная [SHA-bound Review record](../reviews/004c-b11-animated-webp-sha-review.json) создана commit `27dee6da6e5a02cf9239ffafe1f261b09bbd6926` и закреплена за проверенным `reviewedHead` `99dba5aa714364d5d52848f1faa89fe674db2535`.
- Import выполнил существующий `npm run assets:import:animated-webp`; dry-run заранее подтвердил все шесть назначений. Созданы `data/content/animated-webp-v1.json` и production files под `app/public/assets/animations/webp/`.
- Manifest связывает точные Review bytes: SHA-256 Review document `a0c8f74a8e1bb4226569d4af70055abb342129e5ea369a9ff52d0589dc005fef`; import validator возвращает `sha-bound-import-validated` и `imported: true`.

| Candidate | Размер | Bytes | SHA-256 |
| --- | ---: | ---: | --- |
| fast / ew-0117 | 512 | 34164 | `2c375b10724142fbf866a237b1b56c953ff43427b48042813a304af9394c668f` |
| fast / ew-0117 | 768 | 53810 | `90e1107ab3be490b927c1539087efad6b9a99032707dbd6a5124f7a61e8cdefa` |
| fast / ew-0117 | 1024 | 72104 | `4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b` |
| slow / ew-0118 | 512 | 44400 | `6a6651b99f1931be51f038586f92525e2acf2d41b40af433ebab9505f7c7ea48` |
| slow / ew-0118 | 768 | 70260 | `d93304dc7b597d936d5ecadef54d2d0965a583ad128413de01c7dfa3e684c830` |
| slow / ew-0118 | 1024 | 94668 | `5dff99444d050f23c76dce6c5121136fbe73bf0eb4aba39fc0c02fc23b13bcec` |

Скрипт сверил каждый source candidate с production file побайтно. Дополнительная проверка `dist/` подтвердила, что собранный payload содержит те же шесть bytes. Manifest содержит ровно два entry и шесть variants.

## Проверки

- `npm run validate:animated-webp-import` — PASS; шесть production SHA и digest точных Review bytes совпали.
- `npm run validate:release` — PASS: 150 entries, 150 static assets, 2 approved SVG animations и 6 SHA-bound Animated WebP variants.
- `npm run check` под Node.js 26.15.1 — PASS: **184/184** unit tests, server catalog, Telegram module validation, content/import/release gates, browser QA и animation QA.
- Mobile Chromium — **48/48** viewport × DPR × system color-scheme preference; overflow отсутствует. Preference dark не является реализованной dark theme.
- SVG и Animated WebP Runtime browser QA — PASS; WebP проверяет poster bytes, SHA выбранного варианта, видимый frame 1 при autoplay/Replay, Stop и lifecycle.
- `npm run build:release` — PASS; локальный `dist/` payload собран и проверен, 162 files, digest `8017b74f82f90bad447f4eed617a3c9f9320c423849f72a425deb458996d0ca5`. Это локальная сборка без публикации.

После импорта тесты gate-closed и static-only используют изолированные fixtures без production WebP, а release-aware wrapper отдельно валидирует live imported state. `scripts/content-validation.mjs` не менялся; закреплённый B14 SHA остаётся `5fe307445b596339995d75387f8ea5f31df1bb9d526417077ffeeda8bf332506`. Npm script `validate:content` теперь вызывает тот же release-aware wrapper в draft mode, чтобы полный `npm run check` проходил с принятыми B11 assets.

## Оставшиеся проверки

Локальный scope Task 004 закрыт. Реальный Telegram WebView/device, safe-area, native keyboard, voice, account-switch и production privacy QA остаются в будущем staging scope. Черновая спецификация собрана в [Task 005](../tasks/005-staging-and-telegram-clients.md); она не активирует staging и не разрешает внешние действия. CI для актуального PR HEAD проверяется отдельно через [PR #4 checks](https://github.com/dvpot/EnglishWords/pull/4/checks).
