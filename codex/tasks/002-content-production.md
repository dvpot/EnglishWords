# Task 002 — редакционная проверка и производство статических иллюстраций

**Статус:** статическое содержание принято; 150/150 IPA и 150/150 иллюстраций approved. Итоговый B14 Review — ACCEPT 9/9 на exact HEAD 075b1e635ea6616801106b319cd6d914631989af ([PR #2 comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814)). <code>npm run check</code>, release validator и локальная release payload validation пройдены; final CI обновлённого PR HEAD ожидается после push. Release payload не опубликован.

## Цель

Проверить стартовый англо-русский учебный контент, прослеживаемо связать произношение с источниками, подготовить конвейер изображений и выпустить 150 SHA-approved статических иллюстраций в production manifest.

## Критерии Task 002 и результат

| Критерий | Результат | Основное доказательство |
| --- | --- | --- |
| 150 единиц проверены на смысл, часть речи, примеры, русский перевод, beginner usefulness и неоднозначность иллюстрации | Выполнено; стабильные ID сохранены, редакционные решения и история задокументированы | <code>data/content/starter-v1.json</code>, <code>codex/reports/002-cmudict-integration.md</code> |
| Для каждой единицы указаны en-US IPA, статус проверки и источник; непроверенные IPA не выдумываются | Выполнено: 150/150 имеют <code>verified</code> и IPA, включая два явно описанных phrase composition | <code>data/content/PRONUNCIATION_ATTRIBUTION.md</code>, <code>codex/reports/002-cmudict-integration.md</code> |
| Подготовлены визуальные briefs, style decision, пилот из восьми эталонов и воспроизводимый pipeline | Выполнено; все восемь эталонов индивидуально приняты, pipeline и import gates сохранены | <code>docs/content/</code>, <code>codex/reports/002-content-production.md</code> |
| Производство выполнено партиями с provenance, SHA, preflight и независимым Review | Выполнено для B01–B14; решения и исторические audits сохранены в batch manifests и Review-пакетах | <code>codex/reviews/</code>, <code>assets/batches/</code> |
| Production manifest валиден, утверждённые ресурсы находятся в public payload, прежние байты и approved SVG/posters сохранены | Выполнено: 150 approved / 0 planned; 141 ранее approved WebP сохранены побайтно; две SVG-анимации и два poster-файла сохранены | <code>data/content/assets-v1.json</code>, <code>data/content/animations-v1.json</code>, <code>codex/reports/002-content-production-final.md</code> |
| Полный <code>npm run check</code>, <code>npm run validate:release</code> и локальный <code>npm run build:release</code> | Локально пройдены; build payload digest и среда описаны в <code>codex/reports/002-final-closure.md</code>. Final Push/PR CI для обновлённого HEAD ожидается после push |
| Независимый итоговый B14 post-import Review завершён | Выполнено: ACCEPT 9/9 на HEAD 075b1e6…; локальный повтор reviewer-ом не выполнялся, приняты CI и отчётные доказательства | [comment 7892280814](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7892280814) |

## Завершённые части

- Task 002A: редакционная проверка и интеграция IPA с источниками.
- Task 002B: Visual Style v1, принятие восьми эталонов и партии статических иллюстраций B01–B14.
- Task 002C-A/B: согласованы параметры motion-пилота и импортированы две SVG-сцены. Это не означает готовность проигрывающего runtime.
- B14-T01: исправлен lifecycle-aware verifier; исторические checksum snapshots сохранены; добавлены regression tests.
- Официальный импорт B14: dry-run 9/9, импорт 9/9, повторный вызов — idempotent 9/9.

## Границы завершения

Результат Task 002 закрывает производство статических учебных иллюстраций. Работа над animation runtime и Animated WebP вынесена в отдельные будущие задания; она не является частью подтверждения 150/150 статики и не считается выполненной. Точные незавершённые gates перечислены в [Roadmap](../../docs/ROADMAP.md) и [отчёте закрытия](../reports/002-final-closure.md).

Зелёные локальные проверки и CI разрешают представить PR на Review. Они не являются разрешением на Merge, Release, Deploy или Telegram publication.
