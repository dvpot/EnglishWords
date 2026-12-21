import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildChoiceQuestion, isAmbiguousDistractorPair, summarizeProgress } from '../app/src/learning-modes.js';

const catalog = JSON.parse(readFileSync(new URL('../data/content/starter-v1.json', import.meta.url), 'utf8'));

const entries = [
  { id: 'ew-0078', lemma: 'see', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'видеть' } },
  { id: 'ew-0079', lemma: 'look', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'смотреть' } },
  { id: 'ew-0084', lemma: 'read', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'читать' } },
  { id: 'ew-0085', lemma: 'write', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'писать' } },
  { id: 'ew-0088', lemma: 'sleep', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'спать' } },
  { id: 'ew-0101', lemma: 'big', partOfSpeech: 'adjective', category: 'qualities', meaning: { ru: 'большой' } },
];

test('choice questions provide four unique answers and exclude a near-synonym distractor', () => {
  const question = buildChoiceQuestion(entries[0], entries, 'en-to-ru', () => 0);

  assert.deepEqual([...question.choices].sort(), ['видеть', 'писать', 'спать', 'читать']);
  assert.equal(question.prompt, 'see');
  assert.equal(question.answer, 'видеть');
  assert.equal(question.choices.filter((choice) => choice === question.answer).length, 1);
  assert.equal(question.choices.includes('смотреть'), false);
});

test('reverse-direction choice questions use Russian prompt and English answers', () => {
  const question = buildChoiceQuestion(entries[0], entries, 'ru-to-en', () => 0);

  assert.equal(question.prompt, 'видеть');
  assert.equal(question.answer, 'see');
  assert.equal(question.choices.filter((choice) => choice === 'see').length, 1);
  assert.equal(question.choices.includes('look'), false);
});

test('choice questions fall back when fewer than three unambiguous distractors exist', () => {
  const narrowCatalog = [entries[0], entries[1], entries[5]];

  assert.equal(buildChoiceQuestion(entries[0], narrowCatalog, 'en-to-ru', () => 0), null);
});

test('choice questions omit a second entry with the same answer translation', () => {
  const duplicateTranslation = {
    id: 'ew-0000', lemma: 'notice', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'видеть' },
  };
  const question = buildChoiceQuestion(entries[0], [...entries, duplicateTranslation], 'en-to-ru', () => 0);

  assert.equal(question.choices.length, 4);
  assert.equal(question.choices.includes('notice'), false);
});

test('choice questions block every curated near-synonym distractor pair', () => {
  const pairs = [
    ['do', 'make'],
    ['get', 'take'],
    ['hear', 'listen'],
    ['in', 'on'],
    ['near', 'next to'],
    ['say', 'speak'],
    ['look', 'see'],
    ['go', 'walk'],
    ['room', 'bathroom'],
  ];
  const unrelated = [
    { id: 'ew-0084', lemma: 'read', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'читать' } },
    { id: 'ew-0085', lemma: 'write', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'писать' } },
    { id: 'ew-0088', lemma: 'sleep', partOfSpeech: 'verb', category: 'actions', meaning: { ru: 'спать' } },
  ];

  for (const [first, second] of pairs) {
    const target = { id: `target-${first}`, lemma: first, partOfSpeech: 'verb', category: 'actions', meaning: { ru: `target ${first}` } };
    const distractor = { id: `distractor-${second}`, lemma: second, partOfSpeech: 'verb', category: 'actions', meaning: { ru: `target ${second}` } };
    const question = buildChoiceQuestion(target, [target, distractor, ...unrelated], 'en-to-ru', () => 0);

    assert.ok(question, `${first} should have three other safe distractors`);
    assert.equal(question.choices.includes(distractor.meaning.ru), false, `${first} must not use ${second} as a distractor`);
  }
});

test('all same-part-of-speech pairs in the real 150-entry catalog have an audited ambiguity policy', () => {
  assert.equal(catalog.entries.length, 150);
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(catalog.entries, (entry) => entry.partOfSpeech))
    .map(([partOfSpeech, entriesForPart]) => [partOfSpeech, entriesForPart.length])), {
    noun: 70,
    verb: 30,
    adjective: 30,
    numeral: 10,
    preposition: 8,
    adverb: 2,
  });

  const pairs = new Set();
  let candidatePairCount = 0;
  for (let firstIndex = 0; firstIndex < catalog.entries.length; firstIndex += 1) {
    const first = catalog.entries[firstIndex];
    for (const second of catalog.entries.slice(firstIndex + 1)) {
      if (first.partOfSpeech !== second.partOfSpeech) continue;
      candidatePairCount += 1;
      if (isAmbiguousDistractorPair(first, second)) {
        pairs.add([first.lemma, second.lemma].sort((a, b) => a.localeCompare(b, 'en-US')).join('|'));
      }
    }
  }

  assert.equal(candidatePairCount, 3359);
  assert.deepEqual([...pairs].sort(), [
    'bathroom|room',
    'do|make',
    'get|take',
    'go|walk',
    'hear|listen',
    'in|on',
    'look|see',
    'near|next to',
    'say|speak',
  ]);

  const fallbackCards = [];
  for (const entry of catalog.entries) {
    for (const direction of ['en-to-ru', 'ru-to-en']) {
      const question = buildChoiceQuestion(entry, catalog.entries, direction, () => 0);
      if (!question) {
        fallbackCards.push(`${entry.id}:${direction}`);
        continue;
      }
      assert.equal(question.choices.length, 4, `${entry.id} ${direction} should have four choices`);
      assert.equal(new Set(question.choices.map((choice) => choice.normalize('NFKC').toLocaleLowerCase('en-US'))).size, 4,
        `${entry.id} ${direction} should have unique choices`);
      for (const candidate of catalog.entries) {
        if (isAmbiguousDistractorPair(entry, candidate)) {
          const distractor = direction === 'en-to-ru' ? candidate.meaning.ru : candidate.lemma;
          assert.equal(question.choices.includes(distractor), false,
            `${entry.lemma} must not offer audited ambiguous distractor ${candidate.lemma}`);
        }
      }
    }
  }
  assert.deepEqual(fallbackCards, [
    'ew-0149:en-to-ru',
    'ew-0149:ru-to-en',
    'ew-0150:en-to-ru',
    'ew-0150:ru-to-en',
  ], 'only up/down fall back to reveal in both directions because safe same-POS distractors are scarce');
});

test('progress summary reports only SRS summary fields and existing review counters', () => {
  assert.deepEqual(summarizeProgress({
    summary: { reviewed: 2, due: 1, new: 148, total: 150 },
    entries: [
      { reviewCount: 3, againCount: 1 },
      { reviewCount: 2, againCount: 0 },
    ],
  }), {
    reviewed: 2,
    due: 1,
    new: 148,
    total: 150,
    reviewCount: 5,
    againCount: 1,
  });
});
