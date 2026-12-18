# B09 — статические кандидаты на проверку

Партия содержит 14 WebP-кандидатов из утверждённого brief B09. Все файлы находятся вне `app/public`; статус — `pending-owner-review`. Независимый ChatGPT Review принял 14/14 на точном HEAD `b992f2ec7c5726b315e6f3d39412dd329d5f034b`; 18.12.2026 все 14 фактических WebP повторно проверены на HEAD `e1e57297eb2abb3083f1efffc1a5c65192be980f`, SHA-256 совпали 14/14. SHA-bound решение владельца принято; штатный импорт B09 выполнен. Production manifest: 104 approved / 46 planned; post-import Review — [ACCEPT 14/14](../../codex/reviews/002b-b09-import-review.md) на `de0a5065c4ce3f1a47f60063954d92a4a19f075e`; Push/PR CI успешны.

## Состав и визуальный QA

Все 14 WebP просмотрены по отдельности и в браузере. Фактические файлы декодированы при 160, 200, 240 и 512 CSS px с DPR 1, а также при 240 CSS px и DPR 2/3/4. Во всех кандидатах пройдены проверки формата, непрозрачности, отсутствия метаданных, #F7F8FA в пределах ±3 RGB по четырём углам и лимита 100 KiB. Пары walk/run, sit/stand и open/close визуально согласованы. Размеры файлов ниже рекомендованного диапазона 25–70 KiB; файлы не дополнялись искусственно.

| ID | Слово | Краткое содержание | WebP | Размер | SHA-256 |
| --- | --- | --- | --- | ---: | --- |
| ew-0086 | eat — есть | Персонаж ест яблоко; предмет и жест находятся в центре кадра. | [assets/batches/B09/v1/review-webp/ew-0086.webp](../../assets/batches/B09/v1/review-webp/ew-0086.webp) | 14624 bytes | `4884baaa32b4279f3e32cf16023eae57599cfd586977c55533816c75611542b0` |

### ew-0086 — eat
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0086.webp) · SHA-256: `4884baaa32b4279f3e32cf16023eae57599cfd586977c55533816c75611542b0`

![ew-0086 eat](../../assets/batches/B09/v1/review-webp/ew-0086.webp)

| ew-0088 | sleep — спать | Спящий человек под одеялом и луна в окне задают значение sleep. | [assets/batches/B09/v1/review-webp/ew-0088.webp](../../assets/batches/B09/v1/review-webp/ew-0088.webp) | 13866 bytes | `7f8a800a90bc5687defdea86d3ea1db14843023880b9aca73aa174e774842a95` |

### ew-0088 — sleep
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0088.webp) · SHA-256: `7f8a800a90bc5687defdea86d3ea1db14843023880b9aca73aa174e774842a95`

![ew-0088 sleep](../../assets/batches/B09/v1/review-webp/ew-0088.webp)

| ew-0089 | walk — ходить пешком | Обычный шаг, бирюзовая одежда и небольшой парк; сцена вписана в поля. | [assets/batches/B09/v1/review-webp/ew-0089.webp](../../assets/batches/B09/v1/review-webp/ew-0089.webp) | 8894 bytes | `d21fa18998215c77d878f28760b0f2deab62de9ae73c68ec23cc4a620526944c` |

### ew-0089 — walk
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0089.webp) · SHA-256: `d21fa18998215c77d878f28760b0f2deab62de9ae73c68ec23cc4a620526944c`

![ew-0089 walk](../../assets/batches/B09/v1/review-webp/ew-0089.webp)

| ew-0090 | run — бежать | Бег отличает поднятое колено и фаза полёта; палитра и персонаж согласованы с walk. | [assets/batches/B09/v1/review-webp/ew-0090.webp](../../assets/batches/B09/v1/review-webp/ew-0090.webp) | 9724 bytes | `6392a0ab9b0e640ebbaa8a0b78a3aae50acfc7e7944bfa2b09617bb226455464` |

### ew-0090 — run
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0090.webp) · SHA-256: `6392a0ab9b0e640ebbaa8a0b78a3aae50acfc7e7944bfa2b09617bb226455464`

![ew-0090 run](../../assets/batches/B09/v1/review-webp/ew-0090.webp)

| ew-0091 | sit — сидеть | Посадка на стул читается по позе и контакту с сиденьем. | [assets/batches/B09/v1/review-webp/ew-0091.webp](../../assets/batches/B09/v1/review-webp/ew-0091.webp) | 10704 bytes | `b7318f76ae0a2099efc50875c64c8e7a4c77bac2f284a608ac3cbeb0779cd1ef` |

### ew-0091 — sit
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0091.webp) · SHA-256: `b7318f76ae0a2099efc50875c64c8e7a4c77bac2f284a608ac3cbeb0779cd1ef`

![ew-0091 sit](../../assets/batches/B09/v1/review-webp/ew-0091.webp)

| ew-0092 | stand — стоять | Вертикальная поза рядом со стулом ясно отличается от sit. | [assets/batches/B09/v1/review-webp/ew-0092.webp](../../assets/batches/B09/v1/review-webp/ew-0092.webp) | 11876 bytes | `e99b6169cfe8f4ec06ff93de9372e9189967b5884985fc0ff36ca52aa256b1dc` |

### ew-0092 — stand
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0092.webp) · SHA-256: `e99b6169cfe8f4ec06ff93de9372e9189967b5884985fc0ff36ca52aa256b1dc`

![ew-0092 stand](../../assets/batches/B09/v1/review-webp/ew-0092.webp)

| ew-0093 | open — открывать | Руки поднимают крышку коробки; действие и предмет различимы. | [assets/batches/B09/v1/review-webp/ew-0093.webp](../../assets/batches/B09/v1/review-webp/ew-0093.webp) | 8348 bytes | `211c459885760edc3fbfa10c30e6c51cab911ce79a5dfafa57f4110dcc39315f` |

### ew-0093 — open
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0093.webp) · SHA-256: `211c459885760edc3fbfa10c30e6c51cab911ce79a5dfafa57f4110dcc39315f`

![ew-0093 open](../../assets/batches/B09/v1/review-webp/ew-0093.webp)

| ew-0094 | close — закрывать | Руки опускают крышку на коробку; финал пары отличается от open, без стрелок. | [assets/batches/B09/v1/review-webp/ew-0094.webp](../../assets/batches/B09/v1/review-webp/ew-0094.webp) | 6738 bytes | `2e8bc325b13f6bc946ca4bf14405ef11a419f0c7a5ddea87b23dcb39890965df` |

### ew-0094 — close
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0094.webp) · SHA-256: `2e8bc325b13f6bc946ca4bf14405ef11a419f0c7a5ddea87b23dcb39890965df`

![ew-0094 close](../../assets/batches/B09/v1/review-webp/ew-0094.webp)

| ew-0095 | buy — покупать | Покупатель, хлеб и обмен монет у стойки читаются как покупка; валютных знаков нет. | [assets/batches/B09/v1/review-webp/ew-0095.webp](../../assets/batches/B09/v1/review-webp/ew-0095.webp) | 11858 bytes | `23c6ac2a64ecafbcd621f53412150eab77c93c60de0551988e2d5f82ebd6d733` |

### ew-0095 — buy
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0095.webp) · SHA-256: `23c6ac2a64ecafbcd621f53412150eab77c93c60de0551988e2d5f82ebd6d733`

![ew-0095 buy](../../assets/batches/B09/v1/review-webp/ew-0095.webp)

| ew-0096 | help — помогать | Один человек помогает другому нести небольшую коробку. | [assets/batches/B09/v1/review-webp/ew-0096.webp](../../assets/batches/B09/v1/review-webp/ew-0096.webp) | 18110 bytes | `26ddf3898be248a28451145d5379b843a5bfcab86b9912f52662cd21bfb6323b` |

### ew-0096 — help
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0096.webp) · SHA-256: `26ddf3898be248a28451145d5379b843a5bfcab86b9912f52662cd21bfb6323b`

![ew-0096 help](../../assets/batches/B09/v1/review-webp/ew-0096.webp)

| ew-0097 | work — работать | Взрослый работает за столом с ноутбуком; экран без читаемого текста. | [assets/batches/B09/v1/review-webp/ew-0097.webp](../../assets/batches/B09/v1/review-webp/ew-0097.webp) | 12582 bytes | `3c4c22418e2e67a33bb84384702caa9df622d532a4b637942d1c0ee3cb434ed2` |

### ew-0097 — work
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0097.webp) · SHA-256: `3c4c22418e2e67a33bb84384702caa9df622d532a4b637942d1c0ee3cb434ed2`

![ew-0097 work](../../assets/batches/B09/v1/review-webp/ew-0097.webp)

| ew-0098 | play — играть | Два человека и мяч делают игру понятной; в кадре одно основное действие. | [assets/batches/B09/v1/review-webp/ew-0098.webp](../../assets/batches/B09/v1/review-webp/ew-0098.webp) | 19386 bytes | `797bae8d6ec6f04e1f9949307c7b0ef174d894bcfb400b73c2bed699e1964de5` |

### ew-0098 — play
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0098.webp) · SHA-256: `797bae8d6ec6f04e1f9949307c7b0ef174d894bcfb400b73c2bed699e1964de5`

![ew-0098 play](../../assets/batches/B09/v1/review-webp/ew-0098.webp)

| ew-0099 | wash — мыть | Руки находятся под краном; мыло и вода помогают прочитать мытьё. | [assets/batches/B09/v1/review-webp/ew-0099.webp](../../assets/batches/B09/v1/review-webp/ew-0099.webp) | 10704 bytes | `b198075e2cc3a280bd4af5d4789ed09d8f4603ba93bfe166b2f3249e5db2ea0d` |

### ew-0099 — wash
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0099.webp) · SHA-256: `b198075e2cc3a280bd4af5d4789ed09d8f4603ba93bfe166b2f3249e5db2ea0d`

![ew-0099 wash](../../assets/batches/B09/v1/review-webp/ew-0099.webp)

| ew-0100 | want — хотеть | Человек смотрит на банан в облачке мысли; текст в облачке отсутствует. | [assets/batches/B09/v1/review-webp/ew-0100.webp](../../assets/batches/B09/v1/review-webp/ew-0100.webp) | 16066 bytes | `1be3f06865811ba0b0e35b8ea38414ba2fac72c6857bef8511d27742d0b27408` |

### ew-0100 — want
[Открыть WebP](../../assets/batches/B09/v1/review-webp/ew-0100.webp) · SHA-256: `1be3f06865811ba0b0e35b8ea38414ba2fac72c6857bef8511d27742d0b27408`

![ew-0100 want](../../assets/batches/B09/v1/review-webp/ew-0100.webp)

## Независимая проверка

Итог: **ACCEPT 14/14**. Сверены точные SHA, Visual Style v1 и все три пары. Полная оценка reviewer: [codex/reviews/002b-b09-static-review.md](../../codex/reviews/002b-b09-static-review.md). Решение владельца записано в [B09_OWNER_DECISION.md](B09_OWNER_DECISION.md); независимый post-import Review будет записан отдельно.

## Статус решения

Результаты содержат ровно эти candidate SHA-256. Любое изменение WebP изменит SHA и требует повторного review. Отдельное решение владельца должно перечислить точные SHA для утверждения. Все 14 утверждённых WebP импортированы в production по неизменённым SHA. Post-import Review и итоговый CI зафиксируются отдельно.
