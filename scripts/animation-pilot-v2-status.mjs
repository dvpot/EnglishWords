const supersededStatuses = new Set(['superseded-candidate', 'superseded-static-candidate']);

export function resolveGeneratedEntryStatus(previousEntry, generatedEntry) {
  if (supersededStatuses.has(previousEntry?.status) && typeof previousEntry.reason === 'string' && previousEntry.reason.trim()) {
    return { status: previousEntry.status, reason: previousEntry.reason, preservePrevious: true };
  }
  return { status: generatedEntry.status, reason: generatedEntry.reason, preservePrevious: false };
}
