# SHA-bound решение владельца по статическим WebP B09 v1

Дата регистрации: 18.12.2026. Время регистрации решения: 2026-12-18T10:11:44Z.

## Решение и область

В ответ на запрос о приёме статических иллюстраций B09 `ew-0086`, `ew-0088`–`ew-0100` по SHA из [независимого Review](../codex/reviews/002b-b09-static-review.md) владелец проекта ответил: «Утверждаю B09 v1 целиком по SHA из Review». **Принять все 14/14 статических WebP и разрешить импорт только файлов, перечисленных ниже с точными путём, SHA-256 и размером.** Решение относится к точным кандидатам Review. Анимационные файлы, GIF-превью и старые dev-прототипы этим решением не утверждаются.

Review проверил эти WebP на candidate HEAD `e1e57297eb2abb3083f1efffc1a5c65192be980f`; файлы не менялись на последующих документальных HEAD до регистрации решения. Перед импортом штатный pipeline повторно сверяет байты и SHA-256.

## Утверждённые SHA-256

| ID | Lemma | Candidate WebP | SHA-256 | Размер, байт |
| --- | --- | --- | --- | ---: |
| ew-0086 | eat | `assets/batches/B09/v1/review-webp/ew-0086.webp` | `4884baaa32b4279f3e32cf16023eae57599cfd586977c55533816c75611542b0` | 14624 |
| ew-0088 | sleep | `assets/batches/B09/v1/review-webp/ew-0088.webp` | `7f8a800a90bc5687defdea86d3ea1db14843023880b9aca73aa174e774842a95` | 13866 |
| ew-0089 | walk | `assets/batches/B09/v1/review-webp/ew-0089.webp` | `d21fa18998215c77d878f28760b0f2deab62de9ae73c68ec23cc4a620526944c` | 8894 |
| ew-0090 | run | `assets/batches/B09/v1/review-webp/ew-0090.webp` | `6392a0ab9b0e640ebbaa8a0b78a3aae50acfc7e7944bfa2b09617bb226455464` | 9724 |
| ew-0091 | sit | `assets/batches/B09/v1/review-webp/ew-0091.webp` | `b7318f76ae0a2099efc50875c64c8e7a4c77bac2f284a608ac3cbeb0779cd1ef` | 10704 |
| ew-0092 | stand | `assets/batches/B09/v1/review-webp/ew-0092.webp` | `e99b6169cfe8f4ec06ff93de9372e9189967b5884985fc0ff36ca52aa256b1dc` | 11876 |
| ew-0093 | open | `assets/batches/B09/v1/review-webp/ew-0093.webp` | `211c459885760edc3fbfa10c30e6c51cab911ce79a5dfafa57f4110dcc39315f` | 8348 |
| ew-0094 | close | `assets/batches/B09/v1/review-webp/ew-0094.webp` | `2e8bc325b13f6bc946ca4bf14405ef11a419f0c7a5ddea87b23dcb39890965df` | 6738 |
| ew-0095 | buy | `assets/batches/B09/v1/review-webp/ew-0095.webp` | `23c6ac2a64ecafbcd621f53412150eab77c93c60de0551988e2d5f82ebd6d733` | 11858 |
| ew-0096 | help | `assets/batches/B09/v1/review-webp/ew-0096.webp` | `26ddf3898be248a28451145d5379b843a5bfcab86b9912f52662cd21bfb6323b` | 18110 |
| ew-0097 | work | `assets/batches/B09/v1/review-webp/ew-0097.webp` | `3c4c22418e2e67a33bb84384702caa9df622d532a4b637942d1c0ee3cb434ed2` | 12582 |
| ew-0098 | play | `assets/batches/B09/v1/review-webp/ew-0098.webp` | `797bae8d6ec6f04e1f9949307c7b0ef174d894bcfb400b73c2bed699e1964de5` | 19386 |
| ew-0099 | wash | `assets/batches/B09/v1/review-webp/ew-0099.webp` | `b198075e2cc3a280bd4af5d4789ed09d8f4603ba93bfe166b2f3249e5db2ea0d` | 10704 |
| ew-0100 | want | `assets/batches/B09/v1/review-webp/ew-0100.webp` | `1be3f06865811ba0b0e35b8ea38414ba2fac72c6857bef8511d27742d0b27408` | 16066 |

Импорт разрешён только для этих 14 WebP. По завершении production manifest должен отразить новые SHA и provenance, а все ранее утверждённые production rows должны остаться без изменений. Решение не разрешает merge PR, release, deploy или публикацию в Telegram.
