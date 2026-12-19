# Task 002B-B14 — пространственные отношения

**Статус:** девять кандидатов подготовлены; локальный `npm run check` прошёл 19.12.2026 на Node.js 24.24.0; GitHub Push CI [#332](https://github.com/dvpot/EnglishWords/actions/runs/50494493793) и PR CI [#333](https://github.com/dvpot/EnglishWords/actions/runs/50494498414) прошли на Node.js 26.15.0 и commit `c76909c0bc6466e4d938ac89b0c9132a2ca58fc3`. B14 активирована после независимого post-import Review B13 ACCEPT 9/9 и разрешения владельца ([PR #2 comment 7867294988](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7867294988)). Production manifest — 141 approved / 9 planned. Следующий gate — независимый визуальный и технический Review B14.

## Состав

`ew-0141 in`, `ew-0142 on`, `ew-0144 near`, `ew-0145 behind`, `ew-0146 in front of`, `ew-0147 between`, `ew-0148 next to`, `ew-0149 up`, `ew-0150 down`. `ew-0143 under` уже утверждён в пилоте и в эту партию не входит.

## Работа

1. **Выполнено.** Использован Visual Style v1 и единая система пространственных иллюстраций; стрелки присутствуют только у `up`/`down`.
2. **Выполнено.** Source PNG, master PNG 1024×1024 и review WebP 512×512 сохранены вне `app/public`; промпты, инструмент, версии, референсы и SHA записаны.
3. **Выполнено.** Проверены девять композиций и мобильная сетка 160/200/240 CSS px при DPR 2/3/4; различие `near`/`next to` измерено.
4. **Выполнено.** Все девять слов оценены на целесообразность анимации с учётом цикла, autoplay, poster, Stop/Replay, мобильного интерфейса и reduced motion; animation assets не создавались.
5. **Выполнено.** Preflight и проверки кандидатов прошли; полный `npm run check` и `git diff --check` прошли локально. GitHub Push CI #332 и PR CI #333 успешны.
6. **Ожидается.** Независимый визуальный и технический Review ChatGPT будет запрошен на итоговом PR HEAD. Production manifest не менялся, B14 не импортирована.

## Ограничения и gate

- Candidate SHA не являются разрешением на import; все девять строк остаются `planned` до отдельного SHA-bound решения владельца.
- Не изменять утверждённый `ew-0143 under`, его production WebP и SHA, а также другие утверждённые ресурсы.
- Не менять runtime анимации или production animation manifest.
- PR #2 оставить draft. Не выполнять merge, release, deploy или публикацию в Telegram.
