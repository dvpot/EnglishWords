import { db } from 'sdk';
import { catalogEntries } from './catalog.js';
import { createProgressApi } from './progress-api.js';
import { createProgressStore } from './progress-store.js';

export const progressApi = createProgressApi({
  store: createProgressStore(db),
  entries: catalogEntries,
});
