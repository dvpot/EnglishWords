# Решение владельца — утверждение B02

Дата: 15.12.2026. Время регистрации: 2026-12-15T15:27:08Z (UTC, не точное время исходного сообщения).

Дословное решение владельца в чате:

> Утверждаю все десять изображений партии B02 согласно независимому Review. Зафиксируй решение в GitHub, продолжай проект по установленному плану и предоставь короткое задание для чата Codex.

Решение относится к десяти конкретным WebP из [независимого Review B02](../../codex/reviews/002-b02-review.md) на head 75caff417dc88aa153b8626732b594ab339457a2. Перед регистрацией проверено совпадение всех 30 активных source/master/WebP Git blobs между проверенным head и 8c975b1496548607ef9097d060f6773f3825e9b1. SHA-256 подтверждены независимым Review; сверены его таблица и manifest.

| ID | Лемма | SHA-256 WebP |
| --- | --- | --- |
| ew-0011 | house | `241c2d81070f1127355000576e4697e3b1677eb2f81d8f1a15b03e8576ef6bbb` |
| ew-0012 | room | `49dba6308a4d248ffa86f913d7934a23c730011e78fdb917bdddb15e2bd643cd` |
| ew-0013 | door | `e1eeb956ef12e5df62e26152588fbce284b2a2032977ae950ea5f4aee5011ced` |
| ew-0014 | window | `52ad2b86eb3656f5116a22e7eb1a654fb52e61e8350a5e68655779fe10cbb639` |
| ew-0015 | table | `215eee28c33f85efae110a6a8f4470d809c2310a1308429c1ad383eb35b8c84d` |
| ew-0016 | chair | `a056ab5515e6758a29e7cfb4a2d501569d825fbbec44553382867dd5d10be8bc` |
| ew-0017 | bed | `67eb7e2bbb69de188908a0aaf0345a3696f70e5a307d159a9c9ca974c2673494` |
| ew-0018 | kitchen | `feccde31951ee8fb205dfc4a29cd88c5011251d8b28e1ff1d83d8aa45502f147` |
| ew-0019 | bathroom | `53558ff86eea98356d41ff27b3113870b700f14a1a96ff7a5915a0c7dc2e11c7` |
| ew-0020 | lamp | `5bbfcc279ff1193bdaef69230c259845dbf7d00d9199ffba8436b3122c3d16db` |

Все ownerReview approved, привязаны к конкретному пути и SHA; independentReview accepted сохраняется. Новое утверждение требуется при изменении файлов. Повторное разрешение производства не требуется. Фактический импорт ещё не выполнялся; production manifest 18 approved / 132 planned.

Codex последовательно выполняет `npm run assets:batch:import -- --batch B02 --revision 1 --ids ew-0011,ew-0012,ew-0013,ew-0014,ew-0015,ew-0016,ew-0017,ew-0018,ew-0019,ew-0020 --dry-run`, затем ту же команду без --dry-run и повторный импорт. Проверяет 28 approved / 122 planned, десять новых public WebP и сохранность 18 предыдущих. Выполняет npm run check, validate:release (ожидаемый отказ по 122 planned), git diff --check, CI, отчёт и запрос ChatGPT Review. B03 после приёмки импорта B02. Не merge/release/deploy.
