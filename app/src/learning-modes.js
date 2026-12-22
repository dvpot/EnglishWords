const CHOICE_DIRECTIONS = new Set(['en-to-ru', 'ru-to-en']);

// These pairs have overlapping or easily confused meanings in the approved starter catalog.
const AMBIGUOUS_DISTRACTOR_PAIRS = new Set([
  'bathroom|room',
  'do|make',
  'get|take',
  'go|walk',
  'hear|listen',
  'in|on',
  'near|next to',
  'say|speak',
  'look|see',
]);

function normalizeChoice(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase('en-US')
    .replace(/[.,;:!?()[\]{}'"“”«»]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function choiceText(entry, direction) {
  return direction === 'en-to-ru' ? entry?.meaning?.ru : entry?.lemma;
}

export function isAmbiguousDistractorPair(first, second) {
  const pair = [normalizeChoice(first?.lemma), normalizeChoice(second?.lemma)].sort().join('|');
  return AMBIGUOUS_DISTRACTOR_PAIRS.has(pair);
}

function shuffled(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const sample = Number(random());
    const safeSample = Number.isFinite(sample) ? Math.min(Math.max(sample, 0), 0.999999999) : 0;
    const swapIndex = Math.floor(safeSample * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function buildChoiceQuestion(entry, entries, direction, random = Math.random) {
  if (!entry || !Array.isArray(entries) || !CHOICE_DIRECTIONS.has(direction) || typeof random !== 'function') return null;

  const answer = choiceText(entry, direction);
  const prompt = direction === 'en-to-ru' ? entry.lemma : entry.meaning?.ru;
  if (typeof answer !== 'string' || !answer.trim() || typeof prompt !== 'string' || !prompt.trim()) return null;

  const answerKey = normalizeChoice(answer);
  const candidates = entries.filter((candidate) => {
    if (!candidate || candidate.id === entry.id || candidate.partOfSpeech !== entry.partOfSpeech) return false;
    if (isAmbiguousDistractorPair(entry, candidate)) return false;
    const candidateAnswer = choiceText(candidate, direction);
    const candidateKey = normalizeChoice(candidateAnswer);
    return candidateKey && candidateKey !== answerKey;
  });

  const uniqueCandidates = [];
  const seen = new Set([answerKey]);
  for (const candidate of candidates) {
    const candidateAnswer = choiceText(candidate, direction);
    const candidateKey = normalizeChoice(candidateAnswer);
    if (seen.has(candidateKey)) continue;
    seen.add(candidateKey);
    uniqueCandidates.push(candidateAnswer);
  }
  if (uniqueCandidates.length < 3) return null;

  const distractors = shuffled(uniqueCandidates, random).slice(0, 3);
  return Object.freeze({
    direction,
    prompt,
    answer,
    choices: Object.freeze(shuffled([answer, ...distractors], random)),
  });
}

export function isChoiceCorrect(question, selected) {
  return Boolean(question && normalizeChoice(selected) === normalizeChoice(question.answer));
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function summarizeProgress(snapshot) {
  const rows = Array.isArray(snapshot?.entries) ? snapshot.entries : [];
  return Object.freeze({
    reviewed: count(snapshot?.summary?.reviewed),
    due: count(snapshot?.summary?.due),
    new: count(snapshot?.summary?.new),
    total: count(snapshot?.summary?.total),
    reviewCount: rows.reduce((total, row) => total + count(row?.reviewCount), 0),
    againCount: rows.reduce((total, row) => total + count(row?.againCount), 0),
  });
}
