# Независимый Review анимационных кандидатов B07

**Результат: ACCEPT отдельно для rain и snow.**

- Ревьюер: ChatGPT (отдельный SHA-bound Review анимаций).
- Точный candidate HEAD: `3dc13e9a4683e27ed5c62c420ed059f2818ffdd4`.
- Полный пакет и QA: [docs/content/B07_ANIMATION_REVIEW.md](../../docs/content/B07_ANIMATION_REVIEW.md) и [animation-candidate-manifest.json](../../assets/batches/B07/v1/animation-candidate-manifest.json).

| ID | Слово | Решение | SVG SHA-256 | Poster SHA-256 | Moving GIF SHA-256 |
| --- | --- | --- | --- | --- | --- |
| ew-0065 | rain | ACCEPT | `d12d59a028f73babcb6788afb89c0c275b59ccca31a757dcc7d9ff7c2b1d0544` | `eccb82698adbe75079521dfabaae7969c7a3bc3c00abaeec7fe9b32ed445338b` | `beb8c85f0f07566a42c16d7127919e3b8e1be418481f0b1bcc8dacd3870740f2` |
| ew-0066 | snow | ACCEPT | `ddb40a25259dbf3d0318a7761ec0184d3ff921c7a2996d32f25a00c832ba2c0c` | `9eb817e3c8bfb5a04b34a24de382b4e988346bcc1506a54d4c61d5ac10258806` | `f7c65558e3859babf8327d8a7240ef42408cd7ec373ad57fbc12510b9777b74e` |

Rain: пять падающих капель усиливают прямой cue существительного и не превращают сцену в изображение действия. Snow: четыре падающие снежинки и снежный участок чётко отделяют осадки от rain. На 160 CSS px снежинки мелкие и напоминают звёздочки, но повторяемое движение вниз и снежный участок удерживают понятие снегопада; замечание некритичное.

Оба GIF начинают со статического WebP-poster длительностью 2 секунды, затем показывают один проход движения; начало близко совпадает с poster, все кадры отличаются. Browser QA зарегистрировал движение всех 5/5 дождевых капель и 4/4 снежинок в 24 сочетаниях размера/DPR; overflow отсутствует, при reduced motion остаётся видна статическая композиция. SVG не содержит scripts или внешних ресурсов. Scene, poster и preview SHA совпали с candidate manifest.

Семь static-only решений признаны обоснованными: предполагаемое движение декоративно или переводит значение к другому действию/понятию. ACCEPT покрывает только указанные SVG, poster и GIF SHA. Runtime-интеграция приложения не проверялась и отсутствует; static owner approval остаётся отдельно pending. Файлы не менялись.
