# Делегированное решение по статическим WebP B07 v1

Дата регистрации: 17.12.2026. UTC-время регистрации: 2026-12-17T19:00:40Z.

## Основание и область решения

Владелец проекта ранее поручил: «В следующий раз сам проверяй и согласовывай». Это поручение применено к первой следующей партии статических изображений — B07 v1. ChatGPT просмотрел девять фактических WebP, сверил назначение изображений со словами и Visual Style v1, проверил mobile QA из браузерного отчёта и пересчитал SHA-256 всех девяти бинарных файлов из GitHub на HEAD `a46550553248224723a369107075739e58e4ee8c`. Хэши совпали с manifest и независимым Review.

**Решение: принять 9/9 статических WebP B07 v1 и разрешить импорт только указанных ниже файлов.** Это делегированное решение ChatGPT, а не утверждение, будто владелец лично проверил эти изображения. Оно относится только к B07 v1; для следующих статических партий это поручение автоматически не расширяется.

Анимационные сцены rain/snow прошли отдельный SHA-bound Review. Сцены SVG и GIF-предпросмотры этим статическим импортом не охватываются. Merge PR, release, deploy и публикация в Telegram не разрешены.

## Утверждённые SHA-256

| ID | Слово | Candidate | SHA-256 WebP | Размер, байт |
| --- | --- | --- | --- | ---: |
| ew-0061 | sun | `assets/batches/B07/v1/review-webp/ew-0061.webp` | `5d73e4fef1b4cd4212937fbf7a427d7e39c148e9a02b5bd0530004c2f336f9fb` | 13436 |
| ew-0062 | moon | `assets/batches/B07/v1/review-webp/ew-0062.webp` | `4c52c1b96047195dfb61c2722d9af4cf6d69e1aab9518c2609a32a504974d177` | 6260 |
| ew-0063 | tree | `assets/batches/B07/v1/review-webp/ew-0063.webp` | `fd7cfb06654935a5e90773ebbe0cccceb88aa0fa67c351b055d203b359507219` | 12638 |
| ew-0064 | flower | `assets/batches/B07/v1/review-webp/ew-0064.webp` | `c7690f65bff52c8e52707e9009a26b1fa4bcb9caf5649c0086e08deb43c2e81e` | 11528 |
| ew-0065 | rain | `assets/batches/B07/v1/review-webp/ew-0065.webp` | `eccb82698adbe75079521dfabaae7969c7a3bc3c00abaeec7fe9b32ed445338b` | 9732 |
| ew-0066 | snow | `assets/batches/B07/v1/review-webp/ew-0066.webp` | `9eb817e3c8bfb5a04b34a24de382b4e988346bcc1506a54d4c61d5ac10258806` | 17494 |
| ew-0068 | cat | `assets/batches/B07/v1/review-webp/ew-0068.webp` | `22e33059419ec53892e8ee93bed8fd272313dd3e62aaf4233ff38e9cb67ba0c4` | 13200 |
| ew-0069 | bird | `assets/batches/B07/v1/review-webp/ew-0069.webp` | `e12cf5eed8ed93b976c096449f46327a4f7625266b2be9abd85155398637ff17` | 10594 |
| ew-0070 | horse | `assets/batches/B07/v1/review-webp/ew-0070.webp` | `9810071b313df6a592f21d426910f5cc8d789ff442fd64a93082f832c1ba1d78` | 14188 |

Перед импортом каждый файл повторно получен из GitHub на HEAD `a46550553248224723a369107075739e58e4ee8c`; вычисленные бинарные SHA-256 совпали с независимым Review и batch manifest.

## Границы

Разрешено добавить только эти девять WebP в `app/public/assets/vocabulary/` и отметить соответствующие строки `data/content/assets-v1.json` как approved. Предыдущие 66 approved rows, каталог и анимационные сцены сохраняются. Ветка остаётся draft; публикации в Telegram не было.
