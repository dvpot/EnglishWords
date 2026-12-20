# Task 002B-B07 — природа и животные

**Статус: завершено. Исполнитель: Codex.** Предыдущая партия B06 v2 принята после импорта в Review на head `728051763b85a97dcac142bcb6e280f94c7a04b6`; Push CI #214 и PR CI #215 успешны. Решение и заключение: [Review B06 v2](../reviews/002b-b06-v2-import-review.md). Ветка `task/002-content-production`, PR #2 остаётся draft. Источник истины — GitHub.

## Цель

Подготовить девять новых статических иллюстраций партии B07 `nature-animals`, сохранив stable IDs, каталог и утверждённый Visual Style v1. Точные значения и исходные visual brief брать из `data/content/starter-v1.json`; состав партии сверять с `docs/content/PRODUCTION_PLAN.md` и `data/content/production-batches-v1.json`. Не менять примеры, переводы, IPA и другие поля каталога.

| ID | Слово | Перевод | Исходный visual brief |
|---|---|---|---|
| ew-0061 | sun | солнце | Yellow sun in a pale sky |
| ew-0062 | moon | луна | One crescent moon on neutral pale sky |
| ew-0063 | tree | дерево | One leafy tree |
| ew-0064 | flower | цветок | One flower with stem and leaves |
| ew-0065 | rain | дождь | Cloud with falling raindrops |
| ew-0066 | snow | снег | Falling snowflakes over a small snowy patch |
| ew-0068 | cat | кошка | One cat sitting |
| ew-0069 | bird | птица | One small bird perched on a twig |
| ew-0070 | horse | лошадь | One horse standing |

`ew-0067 dog` уже approved и в B07 не входит. Не создавать и не менять его.

## Подготовка и стиль

1. Перед работой сверить актуальные HEAD/PR, `AGENTS.md`, `docs/WORKFLOW.md`, `docs/ROADMAP.md`, [стратегию](../../docs/content/CONTENT_STRATEGY.md), [руководство стиля](../../docs/content/IMAGE_STYLE_GUIDE.md), [pipeline](../../docs/content/CONTENT_PIPELINE.md), [план производства](../../docs/content/PRODUCTION_PLAN.md), а также [решение об анимации](../../docs/content/ANIMATION_OWNER_DECISION.md) и [карту анимационных кандидатов](../../docs/content/ANIMATION_CANDIDATES.md).
2. Сверять визуальный результат с фактическими approved-эталонами `ew-0011 house` и `ew-0036 cup`. Следовать Visual Style v1: semi-flat editorial illustration, мягкий объём, согласованная перспектива, мягкий свет, фон `#F7F8FA`, крупный узнаваемый силуэт, безопасные поля. Не делать плоские пиктограммы, коллажи или псевдофото.
3. Создать по одному оригинальному изображению на ID через доступный image-generation pipeline. Сохранить prompt, применённые референсы, output ID, исходник и provenance. Не выдавать вручную нарисованный SVG или программную композицию за результат генератора; если генератор недоступен, зафиксировать блокер и подготовить точное описание.
4. Уточнить каждую сцену только в пределах исходного смысла: солнце и серп луны должны отличаться сразу; дерево должно иметь видимый ствол и крону; цветок — один цветок со стеблем и листьями; дождь и снег показывать характерными осадками; у cat, bird и horse должен быть узнаваемый вид и ясная поза. Избегать лишнего сюжета, текста, логотипов и водяных знаков.

## Файлы, формат и QA

- Сохранить исходники, masters, финальные WebP, prompts, provenance и manifest в новой revision `assets/batches/B07/v1/`, следуя структуре и полям manifest B06 v2. Все кандидаты держать вне `app/public`.
- Для каждого ID: PNG 1024×1024, sRGB; master и отдельный WebP 512×512 согласно действующему pipeline; удалить ICC/EXIF/XMP; фон `#F7F8FA` с допуском ±3 RGB по углам; непрозрачность; предел WebP 100 KiB, ориентир 25–70 KiB без искусственного увеличения.
- Внести source/master/WebP SHA-256, параметры обработки, точные prompts и references, provenance, проверки декодирования/формата/размера. Поставить статус ожидания Review; не менять `data/content/assets-v1.json`, production-файлы или release gate.
- Просмотреть каждый фактический WebP при 160, 200, 240 и 512 CSS px. Проверить ясность при DPR 2/3/4 и отсутствие значимой потери при мобильном размере. Сохранять отдельные preview-файлы/ссылки для каждого слова; в отчёте и handoff показать действительные WebP прямыми Markdown-ссылками/inline preview, без пустой страницы SVG и без скриншотных замен изображений.

## Анимация

Оценить и записать решение отдельно по каждому ID. По [карте кандидатов](../../docs/content/ANIMATION_CANDIDATES.md) rain и snow имеют приоритет `high`; для остальных семи оценка `conditional`. Рассматривать движение только при явной учебной пользе и не подменять существительное действием. Для rain и snow подготовить отдельные candidate-сцены, если движение осадков действительно помогает распознаванию; иначе дать конкретное объяснение. Для каждого прочего ID зафиксировать `static-only` либо описать конкретную пользу и отдельную сцену.

При наличии кандидатов использовать только разрешённые форматы, таймлайн, fallback, reduced-motion и mobile/DPR требования из решения владельца и существующего animation pipeline. Сцену, poster, provenance, preview GIF/WebP и manifest хранить отдельно от production static manifest и вне `app/public`. Не менять статический WebP ради анимации. Точное решение ChatGPT по анимациям делегировано владельцем в границах [ANIMATION_OWNER_DECISION.md](../../docs/content/ANIMATION_OWNER_DECISION.md): ChatGPT выполняет самостоятельный визуальный и технический Review и SHA-bound согласование кандидата до импорта. Если сцена меняет утверждённый poster/смысл, поведение или выходит за установленные ограничения, остановить её до отдельного решения владельца.

## Review, approval и handoff

1. Обновить [отчёт B07](../reports/002b-b07.md): результат и отдельная ссылка/inline preview по каждому статическому WebP; исправления, фон, QA-размеры и вывод по движению для каждого ID; точные SHA/байты, toolchain, команды и результаты проверок.
2. Добавить в PR прямые ссылки на все девять фактических WebP и, если есть, движущиеся preview. Не заменять изображения скриншотами или контакт-листом.
3. Запустить штатные локальные проверки проекта и CI на финальном HEAD; указать точные результаты. Не заявлять о невыполненном импорте или проверках.
4. Остановить статические файлы вне production и запросить независимый ChatGPT Review, затем SHA-bound решение владельца по девяти static WebP. Статический approval нужен отдельно и не покрывается делегированием по анимациям.
5. Анимационные кандидаты отдельно передать ChatGPT на делегированный SHA-bound Review; дождаться принятия, до импорта сохранить posters, manifest и production boundary. Не смешивать approval анимации с approval статического WebP.
6. После статического approval Codex импортирует только девять утверждённых WebP штатным importer, CI и post-import Review. Любые другие файлы остаются кандидатами. Не выполнять merge, release, deploy и публикацию в Telegram.

Следующий этап определяется post-import Review B07 и актуальным Roadmap.

## Итог выполнения — 17.12.2026

Все 9 WebP получили независимый Review ACCEPT и разовое делегированное SHA-bound решение владельца; импортированы в production branch. Post-import Review — [ACCEPT](../reviews/002b-b07-import-review.md) на exact HEAD `40da0b63cfbc3e90e0023fa076e8f6dc44e665b1`. Push CI [50134347958](https://github.com/dvpot/EnglishWords/actions/runs/50134347958) и PR CI [50134357210](https://github.com/dvpot/EnglishWords/actions/runs/50134357210) успешны. Production manifest — 75 approved / 75 planned. Следующая активная задача: [B08 actions](002b-b08-actions.md). PR #2 остаётся draft; merge/release/deploy и публикации в Telegram не выполнялись.
