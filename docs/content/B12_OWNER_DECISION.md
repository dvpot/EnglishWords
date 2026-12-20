# SHA-bound решение владельца по статическим WebP B12 v1

Дата регистрации: 2026-12-18 UTC. Время решения: 2026-12-18T19:41:47Z.

## Решение и область

Владелец проекта утвердил B12 v1 целиком по точным SHA-256 из Review на HEAD `0598cc37f513398e4cd402945c9734a5217f8565`. **Принять все девять (9/9) статических WebP и разрешить импорт только файлов, перечисленных ниже с точными путём и SHA-256.** Решение относится только к этим девяти статическим изображениям. Анимации B12 не создавались; это решение не активирует B13 и не разрешает merge, release, deploy или публикацию в Telegram.

Перед импортом штатный batch importer повторно сверяет фактические байты кандидатов, SHA-256 решения и Review, production rows, декодирование WebP и безопасные пути.

## Утверждённые SHA-256

| ID | Lemma | Candidate WebP | SHA-256 | Размер, байт |
| --- | --- | --- | --- | ---: |
| ew-0122 | blue | `assets/batches/B12/v1/review-webp/ew-0122.webp` | `afff93d10c03598a0a0c708ed9280dc02d2e904e6cbac2daa513a7cb64c69ee0` | 5998 |
| ew-0123 | green | `assets/batches/B12/v1/review-webp/ew-0123.webp` | `d352b2dd6b5e592204c28729d4ca8561301c9562ad31e1cd941183a95cd18afd` | 6014 |
| ew-0124 | yellow | `assets/batches/B12/v1/review-webp/ew-0124.webp` | `4a89ade5deddf11e3f6f926a1ded871ef7dff9a6d3e868f9c5e0a3f5a4fb53a4` | 7532 |
| ew-0125 | black | `assets/batches/B12/v1/review-webp/ew-0125.webp` | `88ea07ef173623a509015791ba35dc1a6ba2ce0bf5592a922e8c0a49a9796107` | 4948 |
| ew-0126 | white | `assets/batches/B12/v1/review-webp/ew-0126.webp` | `116deacf40993e3a1bc57ed190d6841822a18c949af381ebd4596a7c5874e4f5` | 5500 |
| ew-0127 | brown | `assets/batches/B12/v1/review-webp/ew-0127.webp` | `9688c7ac6a2245fed34661f8f2b73a9ec9847f20b29372c337338ed54e5e046b` | 5286 |
| ew-0128 | pink | `assets/batches/B12/v1/review-webp/ew-0128.webp` | `34d8a914122f3961f38d87ba1f1a560ade3e18cc5815c85c71e87ddaff9c9d39` | 6178 |
| ew-0129 | orange | `assets/batches/B12/v1/review-webp/ew-0129.webp` | `a6aebc90597ef30971152e353f21298bc4a0cdf3631ffc2e2ed006ac3c44341e` | 7142 |
| ew-0130 | purple | `assets/batches/B12/v1/review-webp/ew-0130.webp` | `a526cec51008fd30c7daec4821379d3b2c395e855203ed29317db4a7e8ca7a5c` | 5664 |

Импорт разрешён только для этих девяти WebP. Файлы кандидатов и approved `ew-0121 red` не изменяются.
