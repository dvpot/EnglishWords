# Запрос независимого Review — Task 002C-B SVG

Статус: **независимый Review запрошен** в PR #2, comment `7802524504`, на опубликованном HEAD `0f860953a605fd9621241764a0c843943720f234`. Ответ Review ожидается. Этот пакет не является результатом Review или одобрением владельца.

## Предмет Review

Проверить каждую сцену по указанному точному SVG SHA, связанным manifest/provenance и соответствующему неизменённому approved poster:

- `ew-0040 clock`: `assets/animation-pilot/002c-b/v1/ew-0040-clock/clock-tick.svg`, SHA-256 `932e722d3689c5c19fa2256689e7b228ac02f0dd5bc1607a40dfc245dcb2f6e9`.
- `ew-0133 three`: `assets/animation-pilot/002c-b/v1/ew-0133-three/three-count.svg`, SHA-256 `b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77`.

Постеры для сравнения: `ew-0040` — `9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b`; `ew-0133` — `8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e`.

## Критерии

1. Смысл и временная последовательность: один вперёд tick часов с удержанием; ровно три неизменных яблока с последовательным мягким контуром.
2. Наложение на утверждённые постеры при 160/200/240 CSS px и DPR 2/3/4, в портретном и альбомном viewport; совпадение геометрии, читаемость, отсутствие overflow/перекрытия.
3. Постер-first, Stop/Replay, terminal state, reduced motion, page deactivate/return, ошибка/задержка загрузки и quiz reveal.
4. Безопасность SVG allowlist; корректная связь candidate SHA, manifest, provenance, сценового исходника и утверждённого постера.
5. Отсутствие изменений постеров, production manifest и static gate; запрет импорта до отдельного owner approval по точному candidate path/SHA.

Браузерные доказательства: [отчёт QA](../../assets/animation-pilot/002c-b/v1/qa/browser-qa.json) и мобильные скриншоты в том же каталоге. Запрошенный результат Review должен отдельно зафиксировать вывод по каждому candidate SHA и замечания, если они есть.
