// Selection uses stable sense IDs, not the English spelling.
export function pickEntry(entries, previousId, random = Math.random) {
  if (entries.length === 0) return null;
  const pool = entries.length > 1 ? entries.filter(entry => entry.id !== previousId) : entries;
  return pool[Math.floor(random() * pool.length)];
}
