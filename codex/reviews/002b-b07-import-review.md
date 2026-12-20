# Post-import Review B07 — ACCEPT

Дата: 17.12.2026 UTC. Результат: **ACCEPT 9/9** на импортной ревизии `40da0b63cfbc3e90e0023fa076e8f6dc44e665b1`.

## Проверка

Повторно получены девять production WebP из GitHub и побайтно сверены с SHA-bound решением и batch manifest. Все размеры и SHA-256 совпали; файлы декодируются как WebP 512×512. Production manifest содержит 75 approved / 75 planned. Предыдущие 66 approved rows совпадают с pre-import manifest; каталог карточек и ранее утверждённые animation resources не менялись. Три animation-manifest baseline references совпадают с точным SHA-256 static manifest `0a643d3e7b3f0433ca8eb946eb7332f023cb7e2ed2e0c4bf948eb7aab242851d`.

| ID | Лемма | Production path | Размер, байт | SHA-256 |
| --- | --- | --- | ---: | --- |
| ew-0061 | sun | `app/public/assets/vocabulary/ew-0061.webp` | 13436 | `5d73e4fef1b4cd4212937fbf7a427d7e39c148e9a02b5bd0530004c2f336f9fb` |
| ew-0062 | moon | `app/public/assets/vocabulary/ew-0062.webp` | 6260 | `4c52c1b96047195dfb61c2722d9af4cf6d69e1aab9518c2609a32a504974d177` |
| ew-0063 | tree | `app/public/assets/vocabulary/ew-0063.webp` | 12638 | `fd7cfb06654935a5e90773ebbe0cccceb88aa0fa67c351b055d203b359507219` |
| ew-0064 | flower | `app/public/assets/vocabulary/ew-0064.webp` | 11528 | `c7690f65bff52c8e52707e9009a26b1fa4bcb9caf5649c0086e08deb43c2e81e` |
| ew-0065 | rain | `app/public/assets/vocabulary/ew-0065.webp` | 9732 | `eccb82698adbe75079521dfabaae7969c7a3bc3c00abaeec7fe9b32ed445338b` |
| ew-0066 | snow | `app/public/assets/vocabulary/ew-0066.webp` | 17494 | `9eb817e3c8bfb5a04b34a24de382b4e988346bcc1506a54d4c61d5ac10258806` |
| ew-0068 | cat | `app/public/assets/vocabulary/ew-0068.webp` | 13200 | `22e33059419ec53892e8ee93bed8fd272313dd3e62aaf4233ff38e9cb67ba0c4` |
| ew-0069 | bird | `app/public/assets/vocabulary/ew-0069.webp` | 10594 | `e12cf5eed8ed93b976c096449f46327a4f7625266b2be9abd85155398637ff17` |
| ew-0070 | horse | `app/public/assets/vocabulary/ew-0070.webp` | 14188 | `9810071b313df6a592f21d426910f5cc8d789ff442fd64a93082f832c1ba1d78` |

## CI и ограничения

- Push CI run [50134347958](https://github.com/dvpot/EnglishWords/actions/runs/50134347958): **success**, 105/105 тестов, content validation 150 entries / 150 static assets / 2 approved animations, animation validators, build output и Browser QA пройдены.
- PR CI run [50134357210](https://github.com/dvpot/EnglishWords/actions/runs/50134357210): **success** с теми же результатами.
- Browser QA B07 в batch-пакете проверяет девять candidate WebP при 160/200/240/512 CSS px и DPR 2/3/4; отдельный animation QA — rain/snow при 160/200/240 CSS px и DPR 1/2/3/4, reduced motion и отсутствие overflow. При DPR 3/4 на статике есть лёгкая мягкость из-за 512 px source, силуэты остаются читаемыми.
- Локальный `npm run assets:batch:import` не запускался: checkout репозитория отсутствует. Импорт выполнен через GitHub Git Data API; точные бинарные байты и production state независимо сверены, затем оба CI прошли.
- Анимационный runtime для rain/snow не реализован; фактическое воспроизведение в Telegram не тестировалось. GIF — только moving preview. `app/public` и manifest не означают Telegram publication.

Первый CI commit `286e61fc0f0962914057819775fe26faec4d5fbc` завершился failure из-за ошибочного baseline SHA, рассчитанного с лишним завершающим LF. Значение исправлено в `40da0b63cfbc3e90e0023fa076e8f6dc44e665b1`; WebP и их SHA не менялись. На исправленном HEAD push и PR CI успешны.

## Решение

Импорт B07 принят. Все девять WebP остаются в draft PR #2. Merge, release, deploy и публикация в Telegram не выполнялись.
