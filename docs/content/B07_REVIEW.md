# B07 — пакет независимого Review статических WebP

Статус: **независимый Review ACCEPT 9/9; делегированное SHA-bound решение и импорт выполнены**. Решение по статике: [B07_OWNER_DECISION.md](B07_OWNER_DECISION.md); независимый Review: [codex/reviews/002b-b07-static-review.md](../../codex/reviews/002b-b07-static-review.md). Кандидаты сохранены в партии, точные WebP побайтно импортированы в production-пути.

Цель пакета — проверить фактические файлы по каждому SHA, утверждённый Visual Style v1 и смысл каталога. Исходный brief и exact ImageGen prompt/output ID записаны в [batch manifest](../../assets/batches/B07/v1/manifest.json). Мобильные скриншоты и численные результаты Chromium QA находятся в [qa/browser-results.json](../../assets/batches/B07/v1/qa/browser-results.json); скриншоты — в каталоге [qa/captures](../../assets/batches/B07/v1/qa/captures/).

Референсы стиля: approved `ew-0011 house` SHA `241c2d81070f1127355000576e4697e3b1677eb2f81d8f1a15b03e8576ef6bbb` и `ew-0036 cup` SHA `008dc94ee10fbe04a6659cb713afde4e498b959aff1cc13cef0af1c372c868aa`; сюжеты референсов не копировались.

## Кандидаты

### ew-0061 — sun

Один жёлтый диск с лучами на чистом бледном фоне; сразу отличим от серпа луны.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0061.webp) · 13436 байт · SHA-256 `5d73e4fef1b4cd4212937fbf7a427d7e39c148e9a02b5bd0530004c2f336f9fb`.

![ew-0061 sun — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0061.webp)

### ew-0062 — moon

Один хорошо очерченный тёплый серп; нейтральный фон помогает отличить его от солнца.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0062.webp) · 6260 байт · SHA-256 `4c52c1b96047195dfb61c2722d9af4cf6d69e1aab9518c2609a32a504974d177`.

![ew-0062 moon — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0062.webp)

### ew-0063 — tree

Виден целый силуэт, отдельный ствол и широкая крона.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0063.webp) · 12638 байт · SHA-256 `fd7cfb06654935a5e90773ebbe0cccceb88aa0fa67c351b055d203b359507219`.

![ew-0063 tree — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0063.webp)

### ew-0064 — flower

Один цветок с пятью крупными лепестками, стеблем и двумя листьями.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0064.webp) · 11528 байт · SHA-256 `c7690f65bff52c8e52707e9009a26b1fa4bcb9caf5649c0086e08deb43c2e81e`.

![ew-0064 flower — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0064.webp)

### ew-0065 — rain

Облако и пять крупных отдельных капель; осадки сразу считываются как дождь.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0065.webp) · 9732 байт · SHA-256 `eccb82698adbe75079521dfabaae7969c7a3bc3c00abaeec7fe9b32ed445338b`.

![ew-0065 rain — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0065.webp)

### ew-0066 — snow

Четыре различимые шестилучевые снежинки над снежным участком; сюжет не смешивается с дождём.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0066.webp) · 17494 байт · SHA-256 `9eb817e3c8bfb5a04b34a24de382b4e988346bcc1506a54d4c61d5ac10258806`.

![ew-0066 snow — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0066.webp)

### ew-0068 — cat

Сидящая кошка целиком; читаются уши, морда, лапы и хвост.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0068.webp) · 13200 байт · SHA-256 `22e33059419ec53892e8ee93bed8fd272313dd3e62aaf4233ff38e9cb67ba0c4`.

![ew-0068 cat — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0068.webp)

### ew-0069 — bird

Синяя птица на одной ветке; читаются клюв, сложенное крыло, хвост и лапы.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0069.webp) · 10594 байт · SHA-256 `e12cf5eed8ed93b976c096449f46327a4f7625266b2be9abd85155398637ff17`.

![ew-0069 bird — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0069.webp)

### ew-0070 — horse

Стоящая лошадь целиком; различимы четыре ноги, грива, хвост и копыта.

[Открыть фактический WebP 512×512](../../assets/batches/B07/v1/review-webp/ew-0070.webp) · 14188 байт · SHA-256 `9810071b313df6a592f21d426910f5cc8d789ff442fd64a93082f832c1ba1d78`.

![ew-0070 horse — фактический WebP-кандидат](../../assets/batches/B07/v1/review-webp/ew-0070.webp)


## Проверки

- Все WebP 512×512, декодированы Chromium, непрозрачны, без ICC/EXIF/XMP; углы не дальше 1 RGB от `#F7F8FA`; каждый файл ниже жёсткого лимита 100 KiB.
- Просмотрены фактические WebP при 160, 200, 240 и 512 CSS px. При 240 CSS px проверены DPR 2/3/4. Из-за исходника 512 px при DPR 3/4 видна лёгкая мягкость масштабирования, смысловые силуэты сохраняются.
- Все девять утверждённых WebP побайтно включены в `app/public/assets/vocabulary/`; production manifest — 75 approved / 75 planned. SHA предыдущих 66 approved rows сохранены.
- Независимый Review привязан к exact candidate head и всем девяти WebP SHA; делегированное решение и SHA-bound импорт записаны отдельно.
