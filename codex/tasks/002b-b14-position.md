# Task 002B-B14 — пространственные отношения

**Статус:** B14 v1 утверждена владельцем по точным SHA, импортирована 9/9; независимый итоговый post-import Review ChatGPT ожидается. Решение владельца — [PR #2 comment 7891562691](https://github.com/dvpot/EnglishWords/pull/2#issuecomment-7891562691), на candidate HEAD `d7009410b5e29de9a1b5eb508ddf5471d0cb0f72`. Production manifest — 150 approved / 0 planned. Исторические pre-import checksums сохранены.

## Состав

`ew-0141 in`, `ew-0142 on`, `ew-0144 near`, `ew-0145 behind`, `ew-0146 in front of`, `ew-0147 between`, `ew-0148 next to`, `ew-0149 up`, `ew-0150 down`. `ew-0143 under` уже утверждён в пилоте и в эту партию не входит.

## Работа

1. **Выполнено.** Использован Visual Style v1 и единая система пространственных иллюстраций; стрелки присутствуют только у `up`/`down`.
2. **Выполнено.** Source PNG, master PNG 1024×1024 и review WebP 512×512 сохранены вне `app/public`; промпты, инструмент, версии, референсы и SHA записаны.
3. **Выполнено.** Проверены девять композиций и мобильная сетка 160/200/240 CSS px при DPR 2/3/4; различие `near`/`next to` измерено.
4. **Выполнено.** Все девять слов оценены на целесообразность анимации с учётом цикла, autoplay, poster, Stop/Replay, мобильного интерфейса и reduced motion; animation assets не создавались.
5. **Выполнено.** Preflight и проверки кандидатов прошли; полный `npm run check` и `git diff --check` прошли локально. GitHub Push CI #332 и PR CI #333 успешны.
6. **Выполнено.** Проведены штатные dry-run, импорт 9/9 и повторный запуск для идемпотентности. Новые байты совпадают с утверждёнными SHA; 141 прежнее изображение, две SVG-анимации и их poster-файлы сохранены. Итоговый независимый post-import Review ChatGPT запрашивается на итоговом PR HEAD.

## Ограничения и gate

- Импорт ограничен девятью WebP, одобренными по SHA в решении владельца #7891562691.
- Не изменять утверждённый `ew-0143 under`, его production WebP и SHA, а также другие утверждённые ресурсы.
- Не менять runtime анимации или production animation manifest.
- PR #2 оставить draft. Не выполнять merge, release, deploy или публикацию в Telegram до завершения Review и отдельного разрешения.
