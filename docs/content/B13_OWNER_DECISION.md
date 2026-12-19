# Решение владельца по B13 Numbers v1

Владелец проекта утвердил весь набор B13 v1 19 декабря 2026 года, привязав решение к точным SHA-256 WebP из окончательного независимого Review ChatGPT. Решение записано в [PR #2, комментарий 7866774977](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7866774977) в `2026-12-19T12:08:26Z`.

Review проверил кандидаты на HEAD `f981a28b1be976423cc1ce786d603231c21fc0ea`. Его полная запись и таблица SHA находятся в [002b-b13-static-review.md](../../codex/reviews/002b-b13-static-review.md), опубликованном коммитом `2db8123acdf4420f2ad9d7dd084a0dcdf0d0c46c`. Решение владельца относится ровно к этим девяти SHA:

| ID | Слово | Утверждённый SHA-256 WebP |
| --- | --- | --- |
| ew-0131 | one | `0446ea998fdc04c5bf6d5982e1127987d46be64c4c11fe38187afcc93617c494` |
| ew-0132 | two | `bf1c95ec20131808d8c17675ce217d9e709e669d7454c81161b940a860061368` |
| ew-0134 | four | `8cc7f89c8920b548709fc5452cd3e6b26bed3d5435c82378b30e1e243e2fc399` |
| ew-0135 | five | `ca63ef69f70eee3bf66c2abace5b890659d15884667660b81b4ac9a94e1f499c` |
| ew-0136 | six | `087449bd929cdcf1aa88f407be1e327fb7a5f96ba0652c311b69f8702548a184` |
| ew-0137 | seven | `6cc7d5f22be2ef659f74d1427c7a2576de788c8341201ef4d926f55468ca1dbe` |
| ew-0138 | eight | `de7f1d5c31ad7e944a5e24126ddfeca58e5faad28d5c6f6acbfc096e09d42923` |
| ew-0139 | nine | `5fa9d969b1d88daae06ec76b6600b131c23ed037a42d7d74f52ce9a9906a5734` |
| ew-0140 | ten | `6580b483f9282d87f9f1a920f3afd0f22b6e51feef07afeae1d090c86483e0c3` |

Кандидатные изображения и `ew-0133 three` с утверждённой SVG-анимацией не изменялись. Решение разрешает штатный импорт только перечисленных B13 WebP. После импорта требуется независимый post-import Review ChatGPT; B14 до его завершения не активировать. PR #2 остаётся draft; merge, release, deploy и публикация в Telegram не выполнялись.
