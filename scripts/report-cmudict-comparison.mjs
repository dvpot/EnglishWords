import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HISTORICAL_CATALOG_COMMIT = '0a14208ce3759c439526f54065d1b128df1ce942';
const candidatePath = process.argv[2] ?? 'data/content/cmudict-ipa-candidate-v1.json';
const reportPath = process.argv[3] ?? 'codex/reports/002-cmudict-ipa-comparison.md';
const candidate = JSON.parse(readFileSync(resolve(root, candidatePath), 'utf8'));
const candidateSha256 = createHash('sha256').update(readFileSync(resolve(root, candidatePath))).digest('hex');
const historicalCatalog = execFileSync('git', ['show', `${HISTORICAL_CATALOG_COMMIT}:data/content/starter-v1.json`], {
  cwd: root,
  encoding: 'utf8',
});
const catalog = JSON.parse(historicalCatalog);
const byId = new Map(catalog.entries.map((entry) => [entry.id, entry]));

const EDITORIAL_DISPOSITIONS = Object.freeze({
  'ew-0006': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0015': 'CMUdict явно содержит AH0 + L (/əl/); историческая IPA использует слоговое /l̩/. Сохранить вариантный конфликт до итоговой фонетической вычитки.',
  'ew-0016': 'CMUdict R отображено как /ɹ/; историческая IPA использует /ɛɚ/. Это различие записи rhotic sequence, не основание автоматически менять старую строку.',
  'ew-0020': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0031': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0036': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0038': 'CMUdict ER1 отображено как /ɝ/, историческая IPA записывает r-colored vowel как /ɜɹ/. Сравнение нотаций требует редакционной унификации.',
  'ew-0042': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0043': 'Выбран первый вариант CMUdict IY1 R; сохранена альтернатива IH1 R. Расхождение гласной с исторической формой требует решения редактора произношения.',
  'ew-0050': 'CMUdict R отображено как /ɹ/, историческая IPA использует /ɛɚ/. Это различие записи rhotic sequence.',
  'ew-0053': 'Кандидат сохраняет вторичное ударение и явное AH0 + L; историческая IPA использует слоговое /l̩/ без вторичного знака. Положение границы проверяется по словарной последовательности.',
  'ew-0057': 'CMUdict AH1 даёт /ʌ/, историческая IPA содержит /ɔ/. Это расхождение источников/вариантов en-US, не исправление по умолчанию.',
  'ew-0058': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0068': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0069': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0070': 'CMUdict AO отображено как /ɔ/, историческая IPA использует /o/. Сохраняется как расхождение источниковой фонемы.',
  'ew-0074': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0075': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0077': 'CMUdict UW1 отображено как /u/, историческая IPA использует /oʊ/. Нужна финальная проверка источника прежней транскрипции; старое значение не меняется.',
  'ew-0080': 'CMUdict IY1 R даёт /iɹ/, историческая IPA использует /ɪɚ/. Существенное различие сохранено для языковой проверки.',
  'ew-0087': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0094': 'Для глагола выбрана запись close(2) K L OW1 Z; отличие от истории только в опущенном знаке ударения односложного слова.',
  'ew-0103': 'CMUdict AO даёт /ɔ/, историческая IPA содержит /ɑ/. Это вариантное en-US расхождение.',
  'ew-0104': 'CMUdict AO отображено как /ɔ/, историческая IPA использует /o/. Сохранить до итоговой лингвистической приёмки.',
  'ew-0112': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0126': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0128': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0129': 'Выбран первый вариант AO1 R AH0 N JH, альтернатива AO1 R IH0 N JH сохранена; отличие начальной гласной от исторической записи требует редакционного решения.',
  'ew-0130': 'CMUdict явно содержит AH0 + L (/əl/); историческая IPA использует слоговое /l̩/. Сохранить отличие до унификации записи.',
  'ew-0135': 'Односложное слово: кандидат опускает знак основного ударения по принятой нотации.',
  'ew-0146': 'Историческая запись остаётся pending. CMUdict не содержит целую фразу; это составленный кандидат, который нельзя объявлять словарно подтверждённым.',
  'ew-0147': 'CMUdict first entry IH0 даёт /bɪˈtwin/; историческая IPA использует /bəˈtwin/. Альтернативная IY0 и расхождение сохранены для редактора.',
  'ew-0148': 'Кандидат выбирает слабую запись to(3) T AH0 и даёт /tə/; историческая IPA сохраняет /tu/. Целой фразы в CMUdict нет, нужна отдельная редакционная приёмка.',
});

function sourceLinks(entry) {
  if (entry.selectedSource) {
    return [entry.selectedSource, ...entry.alternatives].map((source, index) =>
      `${index ? 'alt. ' : ''}[${source.key}#L${source.line}](${source.url})`).join(', ');
  }
  return entry.sourceComponents.flatMap((component) => [component.source, ...component.alternatives].map((source, index) =>
    `${component.lemma}${index ? ' alt.' : ''} [${source.key}#L${source.line}](${source.url})`)).join(', ');
}

function escapeCell(value) {
  return String(value ?? '—').replaceAll('|', '\\|').replaceAll('\n', ' ');
}

const rows = candidate.entries.map((entry) => {
  const historical = byId.get(entry.id);
  if (!historical) throw new Error(`Unknown catalog ID ${entry.id}`);
  const historicalIPA = historical.pronunciation.ipa;
  const comparison = historicalIPA === null ? 'исторически pending' : historicalIPA === entry.phonemicIPA ? 'строка совпадает' : 'строки различаются';
  const editorialDisposition = historicalIPA === entry.phonemicIPA
    ? 'Строка совпадает; кандидат остаётся отдельным и неутверждённым источником.'
    : EDITORIAL_DISPOSITIONS[entry.id];
  if (!editorialDisposition) throw new Error(`Missing editorial disposition for ${entry.id}`);
  return {
    ...entry,
    historicalIPA,
    context: `${historical.partOfSpeech}; ${historical.meaning.ru}; ${historical.example.en} → ${historical.example.ru}`,
    comparison,
    editorialDisposition,
    sourceLinks: sourceLinks(entry),
  };
});

const exactMatches = rows.filter((row) => row.historicalIPA !== null && row.historicalIPA === row.phonemicIPA).length;
const different = rows.filter((row) => row.historicalIPA !== null && row.historicalIPA !== row.phonemicIPA).length;
const pending = rows.filter((row) => row.historicalIPA === null).length;
const direct = rows.filter((row) => row.status === 'direct-cmudict-entry').length;
const phrases = rows.length - direct;
const variantRows = rows.filter((row) => row.alternatives?.length).length;
const phraseAlternativeLines = rows.filter((row) => row.sourceComponents)
  .reduce((sum, row) => sum + row.sourceComponents.reduce((componentSum, component) => componentSum + component.alternatives.length, 0), 0);
const lines = [
  '# Сравнение IPA-кандидата CMUdict с историческим набором',
  '',
  `Исторический сравнительный снимок от 15.12.2026. Сравнение всегда использует каталог до интеграции из commit \`${HISTORICAL_CATALOG_COMMIT}\`, а не текущий активный каталог. Кандидат был построен только из ID, лемм, частей речи, закреплённого \`cmudict.dict\` и правил преобразования; его генератор не читает старую IPA. Этот отчёт фиксирует состояние до независимой приёмки кандидата.`,
  '',
  `Источник: CMUdict, commit \`${candidate.source.commit}\`, SHA-256 словаря \`${candidate.source.dictionarySha256}\`, SHA-256 оригинального LICENSE \`${candidate.source.licenseSha256}\`. У кандидата ${direct} прямых словарных строк и ${phrases} редакционных композиций фраз; в ${variantRows} прямых леммах и ${phraseAlternativeLines} компонентных строках сохранены альтернативы CMUdict. Сравнение по точному совпадению строки: ${exactMatches} совпали, ${different} различаются, ${pending} историческая строка ранее оставалась pending. Различие строки само по себе не означает ошибку: CMUdict использует ARPAbet, а старые записи собраны из нескольких источников и правил нотации.`,
  `SHA-256 JSON независимого кандидата: \`${candidateSha256}\`.`,
  '',
  'На момент этого снимка кандидат ещё не был утверждён и не менял активное поле `pronunciation.ipa`. Последующее решение хранится в [приёмке кандидата](https://github.com/dvpot/EnglishWords/blob/7f7b7d1c8dec5d58723b8ee5e49b5e74385630c1/codex/reviews/002-cmudict-acceptance.md). Прямые строки и варианты источника приведены в [отдельном наборе](../../data/content/cmudict-ipa-candidate-v1.json); преобразование воспроизводится скриптом `scripts/build-cmudict-candidate.mjs`, сравнение — `scripts/report-cmudict-comparison.mjs`.',
  '',
  'Контекстная редакционная проверка отметила выбор формы `read` /riːd/ для настоящего времени примера и звонкий вариант глагола `close` /kloʊz/. Для `in front of` и `next to` CMUdict не содержит целых фраз: кандидат явно собирается из словарных компонентов; у `of` применяется AH1 → AH0, а `to` выбирается по отдельной слабой записи T AH0. Эти две транскрипции требуют отдельного языкового утверждения и не заявляются как прямые записи словаря.',
  '',
  'В каждой строке IPA кандидата — широкая фонемная форма. Ударение 1/2 отображается знаками `ˈ`/`ˌ` для многосложной лексемы; в односложных словах знак основного ударения опущен. `AH0` преобразуется в /ə/, ударное `AH` — в /ʌ/, `ER0` — в /ɚ/, ударное `ER` — в /ɝ/, `R` — в /ɹ/. Слоговые границы не выводятся. Таблица не является заключением о полной лингвистической приёмке набора.',
  '',
  'Редакционная сверка охватывает все 150 ID. Для совпавших строк зафиксировано точное совпадение при отдельном статусе кандидата; у каждого несовпадения приведён конкретный вариантный, нотационный или композиционный комментарий. Два фразовых кандидата не утверждаются как источник, а у `ear`, `hear`, `between`, `bus`, `do` и ряда rhotic/слоговых форм прямо отмечены вопросы для последующей лингвистической приёмки.',
  '',
  '| ID | Лемма | Контекст (часть речи; значение; пример → перевод) | Историческая IPA | CMUdict-кандидат | Сверка | Редакционный итог | Источник |',
  '|---|---|---|---|---|---|---|---|',
  ...rows.map((row) => `| ${row.id} | ${escapeCell(row.lemma)} | ${escapeCell(row.context)} | ${escapeCell(row.historicalIPA)} | ${escapeCell(row.phonemicIPA)} | ${row.comparison} | ${escapeCell(row.editorialDisposition)} | ${row.sourceLinks} |`),
  '',
  'Полное исходное уведомление CMUdict и его условия сохранены в `data/content/CMUDICT-LICENSE.txt`; копия включена в статический payload. Этот pre-acceptance отчёт — исторический артефакт и не входит в Mini App. Прежний набор Wiktionary/Cambridge остаётся только в Git history и не переносится в действующий каталог.',
  '',
];

writeFileSync(resolve(root, reportPath), lines.join('\n'));
console.log(`Comparison report written: ${rows.length} rows; ${exactMatches} exact matches, ${different} differences, ${pending} historical pending.`);
