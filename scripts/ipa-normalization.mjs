const RULES = Object.freeze([
  ['expand-optional-segments', /\([^()]+\)/u],
  ['remove-syllable-boundaries', /\./u],
  ['remove-vowel-length', /ː/u],
  ['remove-nonsyllabic-diacritic', /̯/u],
  ['remove-vowel-raising-diacritic', /̝/u],
  ['map-rhotic-approximant', /r/u],
]);

export function normalizeIpa(sourceIpa) {
  if (sourceIpa === null) return null;
  if (typeof sourceIpa !== 'string' || !/^\/[^/]+\/$/u.test(sourceIpa)) {
    throw new TypeError('IPA source must be null or a slash-delimited transcription');
  }

  let body = sourceIpa.slice(1, -1);
  body = body.replace(/\(([^()]+)\)/gu, '$1');
  body = body.replaceAll('.', '');
  body = body.replaceAll('ː', '');
  body = body.replaceAll('̯', '');
  body = body.replaceAll('̝', '');
  body = body.replaceAll('r', 'ɹ');
  return `/${body}/`;
}

export function ipaNormalizationRules(sourceIpa) {
  if (sourceIpa === null) return [];
  if (typeof sourceIpa !== 'string') throw new TypeError('IPA source must be a string or null');
  return RULES.filter(([, pattern]) => pattern.test(sourceIpa)).map(([name]) => name);
}
