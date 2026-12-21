# Task 004 — итоговая контрольная точка

**Статус:** реализация Task 004 готова в ветке `task/004-learning-modes`, PR #4. Merge, remote migration, Release, Deploy и публикация не выполнялись. B11 production import остаётся закрыт до отдельного независимого SHA-bound ACCEPT.

## Review R14/R15

Исправлены замечания [Review comment 7925036585](https://github.com/dvpot/EnglishWords/pull/4#issuecomment-7925036585).

- SVG и Animated WebP runtime владеют временным poster Blob URL через отдельный owner record. Stop, deactivation, смена карточки и Replay во время decode восстанавливают исходный `src`, только если изображение всё ещё указывает на URL этого owner; URL отзывается один раз. Stale decode не меняет poster нового Replay.
- Vite release gate передаёт optional Animated WebP manifest, Review record и SHA точных Review bytes. Release validation проверяет SHA-bound ACCEPT, завершённый импорт и целостность шести production WebP; Review-only state, orphan files, повреждённые bytes и несогласованный Review SHA блокируются.
- Release payload validator проверяет точные Review bytes, reviewed HEAD, два ID, все шесть путей и SHA после сборки. B14-защищённый `scripts/content-validation.mjs` не изменён; его SHA остаётся `5fe307445b596339995d75387f8ea5f31df1bb9d526417077ffeeda8bf332506`.

## Регрессии и проверки

- `tests/poster-blob-ownership.test.mjs` покрывает Stop, deactivation и Replay во время poster decode для SVG и Animated WebP, включая завершение устаревшего decode.
- `tests/animated-webp-import.test.mjs` покрывает закрытый gate, полный SHA-bound imported state в изолированной sandbox, Review без импорта, mismatch/corruption и orphan output. Проверки не создают production B11 артефакты.
- Полный `npm run check` под Node.js 26: **PASS**, 184/184 unit tests и все validation/build/browser suites. Mobile-first Chromium QA: **48/48** комбинаций, без горизонтального overflow.
- `npm run validate:release`: **PASS**, 150 entries, 150 static assets, 2 approved SVG animations, 0 импортированных Animated WebP variants; import gate закрыт.
- B14 lifecycle validation проходит: 55/55 SHA entries. Полный список логов и CI для точного актуального HEAD приведён в [PR #4](https://github.com/dvpot/EnglishWords/pull/4) и его [checks](https://github.com/dvpot/EnglishWords/pull/4/checks).

## B11 и оставшиеся gates

[Пакет независимого B11 Review](../reviews/004c-b11-animated-webp-review-request.md) содержит прямые ссылки на все шесть движущихся fast/slow файлов и полный проверяемый SHA set. SHA fast 1024 px `4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b` совпадает с фактическими bytes и связанными записями.

До независимого ACCEPT production Review record, Animated WebP manifest и шесть production output файлов отсутствуют. Реальные Telegram WebView/device, safe-area, keyboard, account-switch и production privacy проверки остаются отдельными gates.

Подробности mobile-first матрицы: [отчёт 004D](004d-mobile-preflight.md). Архитектурные и workflow ограничения: [архитектура](../../docs/ARCHITECTURE.md) и [workflow](../../docs/WORKFLOW.md).
