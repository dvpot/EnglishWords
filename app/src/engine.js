// Selection uses stable sense IDs, not the English spelling.
export function pickEntry(entries, previousId, random = Math.random) {
  if (entries.length === 0) return null;
  const pool = entries.length > 1 ? entries.filter(entry => entry.id !== previousId) : entries;
  return pool[Math.floor(random() * pool.length)];
}

export function toCard(entry) {
  return {
    id: entry.id,
    lemma: entry.lemma,
    meaning: entry.meaning.ru,
    ipa: entry.pronunciation.ipa,
    exampleEn: entry.example.en,
    exampleRu: entry.example.ru,
    assetId: entry.visual.assetId,
  };
}

export function approvedAssetPath(entry, manifest) {
  if (!entry?.id || entry.visual?.assetId !== entry.id) return null;
  const asset = manifest?.assets?.find(candidate => candidate.id === entry.id);
  if (asset?.status !== 'approved' || asset.path !== `assets/vocabulary/${entry.id}.webp`) return null;
  return asset.path;
}

export function isCurrentImageRequest(requestId, activeRequestId, requestEntryId, currentEntryId) {
  return requestId === activeRequestId && requestEntryId === currentEntryId;
}
