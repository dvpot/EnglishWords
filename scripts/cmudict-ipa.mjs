import { createHash } from 'node:crypto';

export const CMUDICT_REVISION = '74790861f652b15e4ac49015a90074ad62a27690';
export const CMUDICT_SHA256 = '81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22';
export const CMUDICT_LICENSE_SHA256 = 'bd4ce8e44170a5f9f481310ca85c51de3c4f851a65e679b40e603b143bd3542a';
export const CMUDICT_SOURCE_URL = `https://github.com/cmusphinx/cmudict/blob/${CMUDICT_REVISION}/cmudict.dict`;

const PHONE_MAP = Object.freeze({
  AA: 'ɑ', AE: 'æ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', EY: 'eɪ',
  IH: 'ɪ', IY: 'i', OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
  B: 'b', CH: 't͡ʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h',
  JH: 'd͡ʒ', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ', P: 'p',
  R: 'ɹ', S: 's', SH: 'ʃ', T: 't', TH: 'θ', V: 'v', W: 'w',
  Y: 'j', Z: 'z', ZH: 'ʒ',
});

const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']);
const ONSETS = new Set([
  'B', 'CH', 'D', 'DH', 'F', 'G', 'HH', 'JH', 'K', 'L', 'M', 'N', 'P', 'R', 'S', 'SH', 'T', 'TH', 'V', 'W', 'Y', 'Z', 'ZH',
  'S P', 'S T', 'S K', 'S M', 'S N', 'S L', 'S W',
  'P L', 'P R', 'P W', 'P Y', 'B L', 'B R', 'B W', 'B Y',
  'T R', 'T W', 'T Y', 'D R', 'D W', 'D Y', 'K L', 'K R', 'K W', 'K Y',
  'G L', 'G R', 'G W', 'G Y', 'F L', 'F R', 'F Y', 'TH R', 'SH R', 'HH Y', 'V R',
  'S P L', 'S P R', 'S P Y', 'S T R', 'S T Y', 'S K R', 'S K W', 'S K Y',
]);

const VARIANT_OVERRIDES = Object.freeze({
  'ew-0084': {
    key: 'read(2)',
    reason: 'В примере и русском переводе используется настоящее время: read /riːd/, а не прошедшая форма /rɛd/.',
  },
  'ew-0094': {
    key: 'close(2)',
    reason: 'Для глагола close в значении «закрывать» выбран вариант с конечным звонким /z/.',
  },
});

const STRESS_ONSET_OVERRIDES = Object.freeze({
  // CMUdict stress alone cannot retain the transparent compound boundary in bath-room.
  'ew-0019': { 4: 3 },
  // In hos-pi-tal, S is the coda of the first syllable, not part of onset /sp/.
  'ew-0053': { 4: 3 },
});

const PHRASE_PLANS = Object.freeze({
  'ew-0146': {
    lemma: 'in front of',
    editorialNote: 'Фраза собрана из зафиксированных записей компонентов CMUdict; основное фразовое ударение поставлено на front, у of применено контекстное ослабление AH1 → AH0. Это редакционная композиция, а не запись фразы в CMUdict.',
    components: [
      { lemma: 'in', key: 'in' },
      { lemma: 'front', key: 'front', retainMonosyllableStress: true },
      { lemma: 'of', key: 'of', surfaceOverride: 'reduce-primary-ah' },
    ],
  },
  'ew-0148': {
    lemma: 'next to',
    editorialNote: 'Фраза собрана из записей компонентов CMUdict; next сохраняет основное ударение, для to выбран словарный редуцированный вариант T AH0. Это редакционная композиция, а не запись фразы в CMUdict.',
    components: [
      { lemma: 'next', key: 'next', retainMonosyllableStress: true },
      { lemma: 'to', key: 'to(3)' },
    ],
  },
});

function parsePhone(token, lineNumber) {
  const match = /^([A-Z]+)([012])?$/u.exec(token);
  if (!match) throw new Error(`Invalid CMUdict phoneme "${token}" at line ${lineNumber}`);
  const [, base, stress = ''] = match;
  if (VOWELS.has(base) !== Boolean(stress)) {
    throw new Error(`Unexpected stress marker in CMUdict phoneme "${token}" at line ${lineNumber}`);
  }
  if (!VOWELS.has(base) && !PHONE_MAP[base]) {
    throw new Error(`Unsupported CMUdict phoneme "${base}" at line ${lineNumber}`);
  }
  return { token, base, stress };
}

export function parseCMUDict(sourceText) {
  const entries = new Map();
  const lines = sourceText.split(/\r?\n/u);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].split(/\s+#/u, 1)[0].trim();
    if (!line || line.startsWith(';;;')) continue;
    const match = /^(\S+)\s+(.+)$/u.exec(line);
    if (!match) throw new Error(`Malformed CMUdict line ${index + 1}`);
    const [, key, arpabet] = match;
    const phonemes = arpabet.split(/\s+/u).map((token) => parsePhone(token, index + 1));
    const lemma = key.replace(/\(\d+\)$/u, '').toLowerCase();
    const entry = { key, lemma, arpabet: phonemes.map(({ token }) => token).join(' '), phonemes, line: index + 1 };
    const list = entries.get(lemma) ?? [];
    list.push(entry);
    entries.set(lemma, list);
  }
  return entries;
}

export function convertARPAbet(arpabet, { retainMonosyllableStress = false, stressOnsetIndexOverrides = {} } = {}) {
  const tokens = Array.isArray(arpabet) ? arpabet : arpabet.trim().split(/\s+/u);
  const phonemes = tokens.map((token, index) => parsePhone(token, index + 1));
  const vowelIndexes = phonemes.flatMap(({ base }, index) => VOWELS.has(base) ? [index] : []);
  const syllableCount = vowelIndexes.length;
  const stressMarkers = new Map();
  for (let vowel = 0; vowel < vowelIndexes.length; vowel += 1) {
    const vowelIndex = vowelIndexes[vowel];
    const { stress } = phonemes[vowelIndex];
    if (!stress || stress === '0' || (syllableCount === 1 && !retainMonosyllableStress)) continue;
    let onsetStart = vowelIndex;
    if (vowel === 0) {
      onsetStart = 0;
    } else {
      const previousVowel = vowelIndexes[vowel - 1];
      const cluster = phonemes.slice(previousVowel + 1, vowelIndex).map(({ base }) => base);
      for (let offset = 0; offset < cluster.length; offset += 1) {
        if (ONSETS.has(cluster.slice(offset).join(' '))) {
          onsetStart = previousVowel + 1 + offset;
          break;
        }
      }
    }
    onsetStart = Number.isInteger(stressOnsetIndexOverrides[vowelIndex])
      ? stressOnsetIndexOverrides[vowelIndex]
      : onsetStart;
    stressMarkers.set(onsetStart, stress === '1' ? 'ˈ' : 'ˌ');
  }

  let output = '';
  for (let index = 0; index < phonemes.length; index += 1) {
    const { base, stress } = phonemes[index];
    if (stressMarkers.has(index)) output += stressMarkers.get(index);
    let segment;
    if (base === 'AH') {
      segment = stress === '0' ? 'ə' : 'ʌ';
    } else if (base === 'ER') {
      segment = stress === '0' ? 'ɚ' : 'ɝ';
    } else {
      segment = PHONE_MAP[base];
    }
    output += segment;
  }
  return `/${output}/`;
}

function sourceRecord(entry) {
  return {
    key: entry.key,
    arpabet: entry.arpabet,
    line: entry.line,
    url: `${CMUDICT_SOURCE_URL}#L${entry.line}`,
  };
}

function chooseEntry(dictionary, lemma, requestedKey, id) {
  const candidates = dictionary.get(lemma.toLowerCase()) ?? [];
  if (!candidates.length) throw new Error(`No CMUdict entry for ${id} (${lemma})`);
  const selected = requestedKey
    ? candidates.find((entry) => entry.key === requestedKey)
    : candidates[0];
  if (!selected) throw new Error(`CMUdict selection ${requestedKey} not found for ${id} (${lemma})`);
  return { selected, candidates };
}

function applySurfaceOverride(arpabet, override, id) {
  const phones = arpabet.split(/\s+/u);
  if (override !== 'reduce-primary-ah') return phones;
  const index = phones.findIndex((phone) => phone === 'AH1');
  if (index < 0) throw new Error(`Cannot apply AH1 reduction for ${id}`);
  phones[index] = 'AH0';
  return phones;
}

function buildPhraseCandidate(word, dictionary) {
  const plan = PHRASE_PLANS[word.id];
  const components = plan.components.map((component) => {
    const { selected, candidates } = chooseEntry(dictionary, component.lemma, component.key, word.id);
    const surfacePhones = applySurfaceOverride(selected.arpabet, component.surfaceOverride, word.id);
    return {
      lemma: component.lemma,
      source: sourceRecord(selected),
      alternatives: candidates.filter((entry) => entry.key !== selected.key).map((entry) => ({
        ...sourceRecord(entry),
        phonemicIPA: convertARPAbet(entry.arpabet),
      })),
      surfaceArpabet: surfacePhones.join(' '),
      appliedContextRule: component.surfaceOverride ?? null,
      phonemicIPA: convertARPAbet(surfacePhones, { retainMonosyllableStress: Boolean(component.retainMonosyllableStress) }),
    };
  });
  return {
    id: word.id,
    lemma: word.lemma,
    partOfSpeech: word.partOfSpeech,
    status: 'editorial-phrase-composition',
    phonemicIPA: `/${components.map((component) => component.phonemicIPA.slice(1, -1)).join(' ')}/`,
    sourceComponents: components,
    editorialNote: plan.editorialNote,
    editorialApproval: 'pending',
  };
}

export function buildCMUDictCandidate(words, dictionary, sourceText) {
  const sourceSha256 = createHash('sha256').update(sourceText).digest('hex');
  if (sourceSha256 !== CMUDICT_SHA256) {
    throw new Error(`CMUdict source SHA-256 mismatch: expected ${CMUDICT_SHA256}, got ${sourceSha256}`);
  }

  const entries = words.map((word) => {
    if (PHRASE_PLANS[word.id]) return buildPhraseCandidate(word, dictionary);
    const override = VARIANT_OVERRIDES[word.id];
    const { selected, candidates } = chooseEntry(dictionary, word.lemma, override?.key, word.id);
    return {
      id: word.id,
      lemma: word.lemma,
      partOfSpeech: word.partOfSpeech,
      status: 'direct-cmudict-entry',
      phonemicIPA: convertARPAbet(selected.arpabet, {
        stressOnsetIndexOverrides: STRESS_ONSET_OVERRIDES[word.id] ?? {},
      }),
      selectedSource: sourceRecord(selected),
      selectionRule: override ? 'editorial-context-override' : 'first-listed-cmudict-entry',
      selectionReason: override?.reason ?? (candidates.length > 1
        ? 'Выбран первый вариант в закреплённом CMUdict; остальные варианты сохранены для редакционного сравнения.'
        : 'Использована единственная запись леммы в закреплённом CMUdict.'),
      alternatives: candidates.filter((entry) => entry.key !== selected.key).map((entry) => ({
        ...sourceRecord(entry),
        phonemicIPA: convertARPAbet(entry.arpabet),
      })),
      editorialApproval: 'pending',
    };
  });

  return {
    schemaVersion: 1,
    candidateId: 'cmudict-en-us-ipa-v1',
    source: {
      organization: 'Carnegie Mellon University',
      repository: 'cmusphinx/cmudict',
      commit: CMUDICT_REVISION,
      dictionaryPath: 'cmudict.dict',
      dictionaryUrl: CMUDICT_SOURCE_URL,
      dictionarySha256: sourceSha256,
      licenseUrl: `https://github.com/cmusphinx/cmudict/blob/${CMUDICT_REVISION}/LICENSE`,
      licensePath: 'CMUDICT-LICENSE.txt',
      licenseSha256: CMUDICT_LICENSE_SHA256,
    },
    redistributionStatus: 'review-required',
    catalogIntegration: 'not-integrated',
    transcription: {
      locale: 'en-US',
      notation: 'broad phonemic IPA',
      mappingVersion: 'cmudict-arpabet-ipa-v1',
      primaryStress: 'ˈ before CMUdict stress 1; omitted for one-syllable lexical entries',
      secondaryStress: 'ˌ before CMUdict stress 2',
      unstressedAH: 'AH0 → ə',
      stressedAH: 'AH1/AH2 → ʌ',
      unstressedER: 'ER0 → ɚ',
      stressedER: 'ER1/ER2 → ɝ',
      syllableBoundaries: 'not emitted; broad phonemic target',
      rhoticApproximant: 'R → ɹ',
    },
    entries,
  };
}

export function candidateWords(catalog) {
  return catalog.entries.map(({ id, lemma, partOfSpeech }) => ({ id, lemma, partOfSpeech }));
}

export function rebuildCandidateIPA(entry) {
  if (entry.status === 'direct-cmudict-entry') {
    return convertARPAbet(entry.selectedSource.arpabet, {
      stressOnsetIndexOverrides: STRESS_ONSET_OVERRIDES[entry.id] ?? {},
    });
  }
  if (entry.status === 'editorial-phrase-composition') {
    return `/${entry.sourceComponents.map((component) => convertARPAbet(component.surfaceArpabet, {
      retainMonosyllableStress: component.phonemicIPA.includes('ˈ') || component.phonemicIPA.includes('ˌ'),
    }).slice(1, -1)).join(' ')}/`;
  }
  throw new Error(`Unsupported CMUdict candidate status for ${entry.id}: ${entry.status}`);
}
