# Решение владельца — утверждение B04

Дата: 16.12.2026 UTC. Время регистрации: 2026-12-16T08:10:10Z (UTC, не точное время исходного сообщения).

Дословное решение владельца в чате:

> Утверждаю все девять изображений партии B04 согласно независимому Review. Зафиксируй решение в GitHub, продолжай проект по установленному плану и предоставь короткое задание для чата Codex.

Решение относится к девяти конкретным WebP из [независимого Review B04](../../codex/reviews/002-b04-review.md) на head bc6e98a5d234414ba2b6b58c9d39c6ff54f53346. Перед регистрацией проверено совпадение всех 27 активных source/master/WebP Git blobs между проверенным head и e7b439e558e739d414c8286bdc565b9d0bb61251. SHA-256 и размеры WebP подтверждены независимым Review; сверены его таблица и manifest.

| ID | Лемма | SHA-256 WebP |
| --- | --- | --- |
| ew-0031 | phone | `aff8296f5fc9c2dfab668ecfdc5700ec46fca5f95be3bd176fdfd736114c21d6` |
| ew-0032 | key | `cd3683e1d2a46010eb2fd1d06413600d3fd0852ef3e95c466925e41d4751ebc2` |
| ew-0034 | bag | `7a7fdfe7a7f790eb8968bedafd274dfa42c16a5ea7ee92f306ec7058179597b8` |
| ew-0035 | pen | `6e5a1945dbb99c69c116ef8c4c64f8aa08405ab78a6d740d880a3ef5194243b3` |
| ew-0036 | cup | `008dc94ee10fbe04a6659cb713afde4e498b959aff1cc13cef0af1c372c868aa` |
| ew-0037 | shoe | `8e2630852321806bad9a68dd7a306304fa0fcb9eb6581ef41456d82b66367cca` |
| ew-0038 | shirt | `6c7bc59068535a4d86657d06bf30aaf5b578b54e53b8a0686af0e4de625a3222` |
| ew-0039 | money | `6a534c85c7812250a6930709554ffe5a313de22c467d4120c326fe66caae8ed3` |
| ew-0040 | clock | `9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b` |

Все ownerReview approved, привязаны к конкретному пути и SHA; independentReview accepted сохраняется. Новое утверждение требуется при изменении файлов. Повторное разрешение производства не требуется. Фактический импорт ещё не выполнялся; production manifest 37 approved / 113 planned.

Codex выполняет `npm run assets:batch:import -- --batch B04 --revision 1 --ids ew-0031,ew-0032,ew-0034,ew-0035,ew-0036,ew-0037,ew-0038,ew-0039,ew-0040 --dry-run`, затем ту же команду без --dry-run и повторный импорт для проверки идемпотентности. Проверяет 46 approved / 104 planned, девять новых public WebP и сохранность 37 предыдущих. Выполнить npm run check, validate:release (ожидаемый отказ по 104 planned), git diff --check, CI, отчёт и запрос ChatGPT Review. B05 после приёмки импорта B04. Не менять importer без конкретного дефекта. Не merge/release/deploy.
