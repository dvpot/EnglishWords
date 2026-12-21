import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChoiceQuestion, summarizeProgress } from '../app/src/learning-modes.js';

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
