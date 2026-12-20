# B07 — отдельный пакет Review анимационных кандидатов

Статический Review ведётся отдельно в [B07_REVIEW.md](B07_REVIEW.md). Здесь проверяются только две motion-сцены с их точными SVG SHA, poster SHA и moving previews. Статические WebP остаются обязательными fallback и не меняются из-за движения.

## Решение по каждому из девяти слов

| ID | Слово | Оценка | Причина |
| --- | --- | --- | --- |
| ew-0061 | sun | static-only | Лучевой пульс или свечение декоративны и могут сместить смысл к sunrise/weather. |
| ew-0062 | moon | static-only | Смена фаз меняет референт; блик не даёт заметной учебной пользы. |
| ew-0063 | tree | static-only | Покачивание листьев декоративно и не усиливает понятие tree. |
| ew-0064 | flower | static-only | Раскрытие цветка может подсказать blooming как действие вместо существительного flower. |
| ew-0065 | rain | candidate | Падающие капли — прямой зрительный признак rain; отдельная сцена включена для независимого Review. |
| ew-0066 | snow | candidate | Падение и лёгкий дрейф шестилучевых снежинок помогают отличить snow от rain; отдельная сцена включена для независимого Review. |
| ew-0068 | cat | static-only | Моргание или хвостовые движения декоративны и могут ассоциироваться со сном/игрой. |
| ew-0069 | bird | static-only | Взмах крыла смещает учебный смысл к fly; статичная поза на ветке точнее. |
| ew-0070 | horse | static-only | Ходьба или flick хвоста подсказывают действие/движение, а не базовое существительное horse. |

## Rain и snow — отдельные кандидаты

Для rain проверяется один проход пяти капель длительностью 1,5 с; для snow — один проход четырёх отдельных снежинок длительностью 1,8 с. После прохода композиция возвращается в статичное состояние; GIF-предпросмотр показывает именно статический WebP poster во время 2-секундной паузы между проходами. Первоначальный poster-first запуск должен ждать декодирования постера 400 мс. `prefers-reduced-motion` отключает движение, сохраняя статичную композицию. Сцены запускаются только при добавленном классе `is-playing`.

### ew-0065 — rain

Движение падающих капель усиливает прямой признак дождя и не меняет существительное на действие; статический poster остаётся первым и доступен в паузе.

[Движущийся GIF-предпросмотр (11 кадров GIF, 3500 мс цикл, включая 2 с poster)](../../assets/batches/B07/v1/preview-gifs/rain.gif) · SHA-256 `beb8c85f0f07566a42c16d7127919e3b8e1be418481f0b1bcc8dacd3870740f2`

![rain — moving preview](../../assets/batches/B07/v1/preview-gifs/rain.gif)

[Исходная SVG-сцена](../../assets/batches/B07/v1/animation-candidates/ew-0065-rain.svg) · SHA-256 `d12d59a028f73babcb6788afb89c0c275b59ccca31a757dcc7d9ff7c2b1d0544`

Статический WebP-poster/fallback: [assets/batches/B07/v1/review-webp/ew-0065.webp](../../assets/batches/B07/v1/review-webp/ew-0065.webp) · SHA-256 `eccb82698adbe75079521dfabaae7969c7a3bc3c00abaeec7fe9b32ed445338b`.

### ew-0066 — snow

Плавное падение и дрейф отдельных шестилучевых снежинок добавляют cue для снегопада; снежный patch отделяет сцену от дождя.

[Движущийся GIF-предпросмотр (14 кадров GIF, 3800 мс цикл, включая 2 с poster)](../../assets/batches/B07/v1/preview-gifs/snow.gif) · SHA-256 `f7c65558e3859babf8327d8a7240ef42408cd7ec373ad57fbc12510b9777b74e`

![snow — moving preview](../../assets/batches/B07/v1/preview-gifs/snow.gif)

[Исходная SVG-сцена](../../assets/batches/B07/v1/animation-candidates/ew-0066-snow.svg) · SHA-256 `ddb40a25259dbf3d0318a7761ec0184d3ff921c7a2996d32f25a00c832ba2c0c`

Статический WebP-poster/fallback: [assets/batches/B07/v1/review-webp/ew-0066.webp](../../assets/batches/B07/v1/review-webp/ew-0066.webp) · SHA-256 `9eb817e3c8bfb5a04b34a24de382b4e988346bcc1506a54d4c61d5ac10258806`.

## Граница проверки

SVG и GIF — материалы-кандидаты вне `app/public`; GIF предназначен только для визуальной проверки. Приложение пока не подключает этот batch к animation runtime: здесь нет подтверждения фактического Telegram playback, видимости карточки, visibilitychange/deactivation, кнопок или медиа-ошибки. Указанные 400 мс и 2 с — контракт-кандидат для будущего allowlisted runtime, а не реализованное приложение. Browser QA проверил сцены в Chromium при 160/200/240 CSS px и DPR 1/2/3/4 (24 сочетания), наличие движения (5/5 дождевых капель и 4/4 снежинок), отсутствие overflow и остановку/статичную композицию при reduced motion.

Отдельный SHA-bound Review ChatGPT завершён ACCEPT на candidate HEAD `3dc13e9a4683e27ed5c62c420ed059f2818ffdd4`; точные результаты: [codex/reviews/002b-b07-animation-review.md](../../codex/reviews/002b-b07-animation-review.md). ACCEPT анимаций не заменяет статическое решение; статические WebP B07 отдельно приняты делегированным SHA-bound решением в [B07_OWNER_DECISION.md](B07_OWNER_DECISION.md).
