# B13 v1 — окончательный независимый Review статических кандидатов

Дата: 19.12.2026. Ревьюер: ChatGPT. PR #2, ветка `task/002-content-production`.

**Решение: ACCEPT 9/9 статических кандидатов** по точным SHA-256 на проверяемом HEAD `f981a28b1be976423cc1ce786d603231c21fc0ea`. Это техническое принятие ресурсов, не решение владельца и не разрешение импорта. Отдельное замечание по жизненному циклу SHA-verifier необходимо устранить до импорта.

## Проверяемая ревизия и фактические результаты

- Визуальный Review ACCEPT 9/9 на `a844d3b86950bd56fc616b5f9f37d7cfa522d136`: [запись в PR](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7853576918), реальные галереи Chromium 160 CSS px / DPR 2, 3, 4. Сравнение этих двух HEAD: один коммит, 12 файлов; изображения, provenance и production assets/runtime не изменены. Исправлено описание eight (два ряда по четыре).
- Независимый пересчёт выполнен ChatGPT: GitHub Contents API по точному HEAD с encoding=base64, декодирование в байты, отдельная реализация SHA-256 (самопроверка на известном векторе abc). Не использовались вычисленные Codex значения в качестве фактических хэшей. 38/38 записей SHA256SUMS, включая 27/27 source/master/WebP и QA inputs, совпали. Дополнительно независимо пересчитаны 6 файлов: SHA256SUMS, сохранённый результат, production manifest, исходный approved master, production static и SVG three. Итого 44/44 фактических SHA совпали; все размеры в manifest и saved result, пути/SHA в provenance и 9/9 SHA таблицы галереи совпали.
- SHA сохранённого результата: `01fb20081c2fa088e15998236bfd0ed1cf49c436195056a3b654a1ea41674596`; SHA256SUMS: `a7c93473309464cbea6e780c44a73607b5ff95f6c2c53fa6b2bf8bc2bbe3aedb`.
- Production manifest 150 строк, 132 approved / 18 planned, SHA `94261ca5c9a8fb4e94cdcb7b22a5c6b15455c03480f178a167ad86240a3f1f89`. Девять B13 ID имеют planned, их production-пути отсутствуют (404 по точному HEAD). Мастер three: `00116e328efbcdf95b2fd44d6ed909ffb608b0059b39892a19668770d8eed51f`; static: `8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e`; SVG: `b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77`. Все совпали.
- GitHub Actions по точному HEAD: [push #320](https://github.com/dvpot/EnglishWords/actions/runs/50481663503), [PR #321](https://github.com/dvpot/EnglishWords/actions/runs/50481669257) — completed/success, job checks и шаг полной проверки success. 105/105 тестов и Browser QA зафиксированы в отчёте Codex. ChatGPT не запускал полный npm check заново; независимая проверка включала пересчёт байтов и сверку с метаданными. Физические устройства и Telegram WebView не проверялись.

## Решение по каждому WebP

| ID | Слово | SHA-256 | Review |
| --- | --- | --- | --- |
| ew-0131 | one | `0446ea998fdc04c5bf6d5982e1127987d46be64c4c11fe38187afcc93617c494` | ACCEPT |
| ew-0132 | two | `bf1c95ec20131808d8c17675ce217d9e709e669d7454c81161b940a860061368` | ACCEPT |
| ew-0134 | four | `8cc7f89c8920b548709fc5452cd3e6b26bed3d5435c82378b30e1e243e2fc399` | ACCEPT |
| ew-0135 | five | `ca63ef69f70eee3bf66c2abace5b890659d15884667660b81b4ac9a94e1f499c` | ACCEPT |
| ew-0136 | six | `087449bd929cdcf1aa88f407be1e327fb7a5f96ba0652c311b69f8702548a184` | ACCEPT |
| ew-0137 | seven | `6cc7d5f22be2ef659f74d1427c7a2576de788c8341201ef4d926f55468ca1dbe` | ACCEPT |
| ew-0138 | eight | `de7f1d5c31ad7e944a5e24126ddfeca58e5faad28d5c6f6acbfc096e09d42923` | ACCEPT |
| ew-0139 | nine | `5fa9d969b1d88daae06ec76b6600b131c23ed037a42d7d74f52ce9a9906a5734` | ACCEPT |
| ew-0140 | ten | `6580b483f9282d87f9f1a920f3afd0f22b6e51feef07afeae1d090c86483e0c3` | ACCEPT |

## Замечание B13-T01 — проверка должна поддерживать дальнейшие стадии

`assets/batches/B13/v1/verify-sha256.mjs` включён в общий `npm run check`, но проверяет только pre-import snapshot: строки 161–167 требуют 132/18, not-imported и pending owner; строка 184 требует candidate-static; строки 326–330 требуют неизменный production manifest 132/18 и фиксированный SHA; строка 379 сравнивает сохранённую проекцию с текущей. При штатном переходе review/owner/import состояния и при B14 эти предположения закономерно станут ложными. Даже изменение review-полей batch manifest потребует обновления SHA256SUMS, а сохранённый исторический audit не должен подменяться задним числом.

Это не дефект девяти принятых WebP; это блокирующее замечание к подготовке импорта. Codex: до import приспособить проверку к lifecycle, сохранив неизменное историческое свидетельство точного HEAD и SHA, проверку всех неизменяемых ресурсов и owner/review exact-SHA gate. Отдельно проверять живой production manifest и побайтное соответствие approved B13 production candidates после авторизованного импорта; допустить последующее штатное увеличение approved B14, не разрешая изменение утверждённых B13 SHA. Не отключать verifier и не ослаблять защиту от подмены; добавить regression tests pre/post, неутверждённого ресурса, подмены байтов и дальнейшего допустимого роста manifest. Обновить SHA/QA для новых файлов отдельно от исторического evidence.

## Следующий шаг

Владелец отдельно утверждает девять точных WebP SHA выше; Codex регистрирует independentReview и owner decision, устраняет B13-T01, выполняет штатный dry-run/import, повторный идемпотентный импорт, синхронизирует dependent manifests/baselines, запускает полный check и push/PR CI. Ожидаемый итог после разрешённого импорта: 141 approved / 9 planned, все предыдущие 132 approved неизменны. ChatGPT выполняет post-import Review. B14 до его принятия не активировать. PR #2 остаётся draft; merge/release/deploy/Telegram publication запрещены.
