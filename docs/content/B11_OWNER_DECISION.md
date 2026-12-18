# SHA-bound решение владельца по статическим WebP B11

Дата регистрации: 2026-12-18. Время регистрации решения: 2026-12-18T17:52:08Z.

## Решение и область

В ответ на запрос о приёме статических WebP B11 по точным SHA из [независимого Review](../../codex/reviews/002b-b11-static-review.md) владелец проекта ответил: «ОК, принимаем и продолжай проект EnglishWords». **Принять все четыре статических WebP и разрешить импорт только перечисленных ниже файлов с точными путём, SHA-256 и размером.**

Решение относится только к статическим постерам. Кандидаты Animated WebP для fast/slow этой записью владельца не утверждаются; их отдельный ChatGPT Review записан в [B11 animation Review](../../codex/reviews/002b-b11-animation-review.md).

Независимый static Review проверил файлы на candidate HEAD ac2c13eb991cdae6b504b9b0aa30a12cd527a012. На HEAD `b0ce70b8b309acda3c9068ebff23d58ee75ce051` все четыре файла повторно сверены по фактическим байтам; SHA совпали с Review. Штатный dry-run, import и повторный идемпотентный запуск завершены успешно на import HEAD `aaeafdb87b2d7c346dd973810b3e33c2a3170287`; post-import Review принял 4/4, Push/PR CI успешны.

## Утверждённые SHA-256

| ID | Lemma | Candidate WebP | SHA-256 | Размер, байт |
| --- | --- | --- | --- | ---: |
| ew-0117 | fast | `assets/batches/B11/v1/review-webp/ew-0117.webp` | `c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95` | 7804 |
| ew-0118 | slow | `assets/batches/B11/v1/review-webp/ew-0118.webp` | `59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a` | 10496 |
| ew-0119 | full | `assets/batches/B11/v1/review-webp/ew-0119.webp` | `aded5b19598cb5a8e8c65f20b8b319104b7f2cec02ea2e218934d60031cc2e0d` | 6374 |
| ew-0120 | empty | `assets/batches/B11/v1/review-webp/ew-0120.webp` | `bc05d09ee568f97a966c1bd9151eb6a3a54c7621008f278f7a1a0f0b9a40bf24` | 5020 |

Импорт разрешён только для этих четырёх статических WebP. Решение не разрешает merge PR, release, deploy или публикацию в Telegram.
