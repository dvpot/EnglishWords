# Post-import Review B09 v1

**Проверяемая ревизия:** `de0a5065c4ce3f1a47f60063954d92a4a19f075e`
**Итог:** ACCEPT 14/14. Проверены импортированные production bytes, сохранность предыдущих ресурсов, baselines и CI на точном HEAD `de0a5065c4ce3f1a47f60063954d92a4a19f075e`.

## Сверка production bytes

Каждый файл получен из GitHub на проверяемом HEAD. Git blob SHA проверен против локального импортированного объекта; SHA-256 и размер проверены по файлу и сверены с owner decision, batch manifest и production manifest.

| ID | Lemma | Production path | Bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| ew-0086 | eat | `app/public/assets/vocabulary/ew-0086.webp` | 14624 | `4884baaa32b4279f3e32cf16023eae57599cfd586977c55533816c75611542b0` |
| ew-0088 | sleep | `app/public/assets/vocabulary/ew-0088.webp` | 13866 | `7f8a800a90bc5687defdea86d3ea1db14843023880b9aca73aa174e774842a95` |
| ew-0089 | walk | `app/public/assets/vocabulary/ew-0089.webp` | 8894 | `d21fa18998215c77d878f28760b0f2deab62de9ae73c68ec23cc4a620526944c` |
| ew-0090 | run | `app/public/assets/vocabulary/ew-0090.webp` | 9724 | `6392a0ab9b0e640ebbaa8a0b78a3aae50acfc7e7944bfa2b09617bb226455464` |
| ew-0091 | sit | `app/public/assets/vocabulary/ew-0091.webp` | 10704 | `b7318f76ae0a2099efc50875c64c8e7a4c77bac2f284a608ac3cbeb0779cd1ef` |
| ew-0092 | stand | `app/public/assets/vocabulary/ew-0092.webp` | 11876 | `e99b6169cfe8f4ec06ff93de9372e9189967b5884985fc0ff36ca52aa256b1dc` |
| ew-0093 | open | `app/public/assets/vocabulary/ew-0093.webp` | 8348 | `211c459885760edc3fbfa10c30e6c51cab911ce79a5dfafa57f4110dcc39315f` |
| ew-0094 | close | `app/public/assets/vocabulary/ew-0094.webp` | 6738 | `2e8bc325b13f6bc946ca4bf14405ef11a419f0c7a5ddea87b23dcb39890965df` |
| ew-0095 | buy | `app/public/assets/vocabulary/ew-0095.webp` | 11858 | `23c6ac2a64ecafbcd621f53412150eab77c93c60de0551988e2d5f82ebd6d733` |
| ew-0096 | help | `app/public/assets/vocabulary/ew-0096.webp` | 18110 | `26ddf3898be248a28451145d5379b843a5bfcab86b9912f52662cd21bfb6323b` |
| ew-0097 | work | `app/public/assets/vocabulary/ew-0097.webp` | 12582 | `3c4c22418e2e67a33bb84384702caa9df622d532a4b637942d1c0ee3cb434ed2` |
| ew-0098 | play | `app/public/assets/vocabulary/ew-0098.webp` | 19386 | `797bae8d6ec6f04e1f9949307c7b0ef174d894bcfb400b73c2bed699e1964de5` |
| ew-0099 | wash | `app/public/assets/vocabulary/ew-0099.webp` | 10704 | `b198075e2cc3a280bd4af5d4789ed09d8f4603ba93bfe166b2f3249e5db2ea0d` |
| ew-0100 | want | `app/public/assets/vocabulary/ew-0100.webp` | 16066 | `1be3f06865811ba0b0e35b8ea38414ba2fac72c6857bef8511d27742d0b27408` |

## Manifest и сохранность production

- SHA-256 `data/content/assets-v1.json`: `0ce0bbb24a31e9a00fef6def462df62b58da563f4f801fab4195764813b41e23`. Итог: **104 approved / 46 planned**.
- Сверка с родителем импорта `c4d05ee48e1570d21131440118a32c113e658c46`: все **90** предыдущих approved rows идентичны, и каждый прежний production-файл соответствует его SHA-256.
- Все три активные animation baselines используют SHA static manifest `0ce0bbb24a31e9a00fef6def462df62b58da563f4f801fab4195764813b41e23`; два dev animation manifests также показывают counts **104/46**.
- Постеры B09 совпадают побайтно с утверждёнными WebP; файлы 512×512, без повторного преобразования. Все 14 меньше hard limit 100 KiB.
- Анимации B09 не утверждались и не импортировались. Старые прототипы `ew-0089 walk` и `ew-0093 open` остаются `superseded-candidate` и не подключены к production.
- Исправлена проверка исторического animation pilot v1: записи `missing-artwork` остаются фактически историческими, хотя позднее для тех же ID появился approved static WebP; animation prototypes не затрагивались.

## CI и итог

- Push CI: [run #50276330747](https://github.com/dvpot/EnglishWords/actions/runs/50276330747) — **success**.
- PR CI: [run #50276342220](https://github.com/dvpot/EnglishWords/actions/runs/50276342220) — **success**.
- На обоих runs: 105/105 тестов, content validation, animation validators, Browser QA на Chromium 160.0.8195.19; 002C-B browser QA — 10 checks, 126 mobile samples, 0 errors.

PR #2 остаётся open/draft. Merge, release, deploy и публикация в Telegram не выполнялись.
