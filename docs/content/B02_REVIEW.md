# B02 — промежуточный пакет кандидатов

Статус на 15.12.2026: 7 из 10 файлов созданы и подготовлены. Это промежуточный снимок производства; независимый Review пока не запрашивается. Партия не импортирована. В production manifest остаётся 18 `approved` / 132 `planned`.

Полные prompts, provenance встроенного ImageGen, output ID, исходники, мастера 1024 × 1024, WebP 512 × 512, SHA-256 и технические измерения записаны в [manifest B02](../../assets/batches/B02/v1/manifest.json). Все картинки ниже — WebP-кандидаты; оригиналы и мастера находятся вне `app/public`.

| ID | Лемма | WebP-кандидат | SHA-256 WebP | Исходник / мастер |
| --- | --- | --- | --- | --- |
| ew-0011 | house — дом | [<img src="../../assets/batches/B02/v1/review-webp/ew-0011.webp" width="160" alt="ew-0011 house">](../../assets/batches/B02/v1/review-webp/ew-0011.webp) | `241c2d81070f1127355000576e4697e3b1677eb2f81d8f1a15b03e8576ef6bbb` | [source](../../assets/batches/B02/v1/source/ew-0011.png) · [master](../../assets/batches/B02/v1/master/ew-0011.png) |
| ew-0013 | door — дверь | [<img src="../../assets/batches/B02/v1/review-webp/ew-0013.webp" width="160" alt="ew-0013 door">](../../assets/batches/B02/v1/review-webp/ew-0013.webp) | `e1eeb956ef12e5df62e26152588fbce284b2a2032977ae950ea5f4aee5011ced` | [source](../../assets/batches/B02/v1/source/ew-0013.png) · [master](../../assets/batches/B02/v1/master/ew-0013.png) |
| ew-0014 | window — окно | [<img src="../../assets/batches/B02/v1/review-webp/ew-0014.webp" width="160" alt="ew-0014 window">](../../assets/batches/B02/v1/review-webp/ew-0014.webp) | `52ad2b86eb3656f5116a22e7eb1a654fb52e61e8350a5e68655779fe10cbb639` | [source](../../assets/batches/B02/v1/source/ew-0014.png) · [master](../../assets/batches/B02/v1/master/ew-0014.png) |
| ew-0015 | table — стол | [<img src="../../assets/batches/B02/v1/review-webp/ew-0015.webp" width="160" alt="ew-0015 table">](../../assets/batches/B02/v1/review-webp/ew-0015.webp) | `215eee28c33f85efae110a6a8f4470d809c2310a1308429c1ad383eb35b8c84d` | [source](../../assets/batches/B02/v1/source/ew-0015.png) · [master](../../assets/batches/B02/v1/master/ew-0015.png) |
| ew-0016 | chair — стул | [<img src="../../assets/batches/B02/v1/review-webp/ew-0016.webp" width="160" alt="ew-0016 chair">](../../assets/batches/B02/v1/review-webp/ew-0016.webp) | `a056ab5515e6758a29e7cfb4a2d501569d825fbbec44553382867dd5d10be8bc` | [source](../../assets/batches/B02/v1/source/ew-0016.png) · [master](../../assets/batches/B02/v1/master/ew-0016.png) |
| ew-0017 | bed — кровать | [<img src="../../assets/batches/B02/v1/review-webp/ew-0017.webp" width="160" alt="ew-0017 bed">](../../assets/batches/B02/v1/review-webp/ew-0017.webp) | `67eb7e2bbb69de188908a0aaf0345a3696f70e5a307d159a9c9ca974c2673494` | [source](../../assets/batches/B02/v1/source/ew-0017.png) · [master](../../assets/batches/B02/v1/master/ew-0017.png) |
| ew-0020 | lamp — лампа | [<img src="../../assets/batches/B02/v1/review-webp/ew-0020.webp" width="160" alt="ew-0020 lamp">](../../assets/batches/B02/v1/review-webp/ew-0020.webp) | `5bbfcc279ff1193bdaef69230c259845dbf7d00d9199ffba8436b3122c3d16db` | [source](../../assets/batches/B02/v1/source/ew-0020.png) · [master](../../assets/batches/B02/v1/master/ew-0020.png) |

## Предварительные проверки

- Для 7/7 кандидатов сохранены отдельные оригиналы PNG 1254 × 1254, подготовлены master PNG 1024 × 1024 и WebP 512 × 512 закреплённым Playwright 1.66.0 / Chromium 160.0.8195.19.
- Все 7 WebP декодируются Chromium, непрозрачны; конвертер удалил ICC/EXIF/XMP. Угловой фон укладывается в допуск ±3 RGB уровня: максимальное отклонение от `#F7F8FA` — 2; максимальный разброс каналов между углами — 2.
- Размер WebP — 4.1–13.2 KiB; все ниже целевого диапазона 25–70 KiB, при этом ниже жёсткого предела 100 KiB. Файлы не увеличивались искусственно.
- Предварительная визуальная проверка: дом читается как целый отдельно стоящий дом; дверь закрыта, с ручкой и рамой; окно имеет четыре голубые секции; стол пустой и с четырьмя ножками; стул показывает сиденье, спинку и четыре ножки; кровать застелена, с одной подушкой; лампа включена, свечение сохраняет нейтральный фон.

## Незавершённые кандидаты

`ew-0012 room`, `ew-0018 kitchen` и `ew-0019 bathroom` ещё не имеют исходников. Встроенный генератор несколько раз завершил эти интерьерные сцены по timeout. Владелец разрешил CLI fallback, однако `OPENAI_API_KEY` отсутствует в текущем окружении. Передача секрета через чат не запрашивается; безопасный способ настройки описан владельцу отдельно. После появления трёх реальных файлов пакет будет дополнен и только затем отправлен на независимый ChatGPT Review.

Не утверждать файлы только на основании этого промежуточного пакета. Не импортировать B02 до отдельного решения владельца по каждому конкретному WebP SHA-256.
