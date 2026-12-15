export const PILOT_ASSETS = Object.freeze([
  Object.freeze({ id: 'ew-0025', lemma: 'apple', outputId: 'exec-0eb6de91-3881-4eb6-9e9d-c33bd7e7ce04.png' }),
  Object.freeze({ id: 'ew-0033', lemma: 'book', outputId: 'exec-501ec304-38fa-4e8d-b5f0-7fd7ce415120.png' }),
  Object.freeze({ id: 'ew-0067', lemma: 'dog', outputId: 'exec-251c0edb-9a2c-4e84-a393-7c47b854da73.png' }),
  Object.freeze({ id: 'ew-0087', lemma: 'drink', outputId: 'exec-58ae22f6-a63e-4189-bab9-b434fbea59ef.png' }),
  Object.freeze({ id: 'ew-0101', lemma: 'big', outputId: 'exec-dc9e71c6-44d6-49b6-9187-79bb09215a65.png' }),
  Object.freeze({ id: 'ew-0121', lemma: 'red', outputId: 'exec-1014afb1-a80f-4480-a25f-2911012c4397.png' }),
  Object.freeze({ id: 'ew-0133', lemma: 'three', outputId: 'exec-00ad0713-c8d2-49fe-875c-5356e0715428.png' }),
  Object.freeze({ id: 'ew-0143', lemma: 'under', outputId: 'exec-6d4246cc-77d2-4d49-92ee-2b04521961bc.png' }),
]);

export const PILOT_IDS = Object.freeze(PILOT_ASSETS.map(({ id }) => id));

export function pilotAssetPaths(id) {
  if (!PILOT_IDS.includes(id)) throw new Error(`unknown pilot asset ID ${id}`);
  return {
    source: `assets/pilot/v1/source/${id}.png`,
    master: `assets/pilot/v1/master/${id}.png`,
    productionCandidate: `assets/pilot/v1/review-webp/${id}.webp`,
    production: `assets/vocabulary/${id}.webp`,
  };
}
