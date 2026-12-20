import { check, index, integer, sql, table, text, unique } from 'sdk/db';

const MAX_SAFE_INTEGER = sql.raw('9007199254740991');

export const progressGenerations = table('progress_generations', {
  userId: integer('user_id').primaryKey(),
  generation: integer('generation').notNull().default(0),
  updatedAt: integer('updated_at').notNull(),
}, (t) => ({
  userIdCheck: check('progress_generations_user_id_check', sql`${t.userId} > 0 AND ${t.userId} <= ${MAX_SAFE_INTEGER}`),
  generationCheck: check('progress_generations_generation_check', sql`${t.generation} BETWEEN 0 AND ${MAX_SAFE_INTEGER}`),
  updatedAtCheck: check('progress_generations_updated_at_check', sql`${t.updatedAt} >= 0`),
}));

export const userProgress = table('user_progress', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  entryId: text('entry_id').notNull(),
  generation: integer('generation').notNull(),
  correctStreak: integer('correct_streak').notNull(),
  reviewCount: integer('review_count').notNull(),
  againCount: integer('again_count').notNull(),
  lastResult: text('last_result'),
  lastReviewedAt: integer('last_reviewed_at').notNull(),
  dueAt: integer('due_at').notNull(),
  revision: integer('revision').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (t) => ({
  userEntry: unique('user_progress_user_entry_unique').on(t.userId, t.entryId),
  userGenerationDue: index('user_progress_user_generation_due_idx').on(t.userId, t.generation, t.dueAt),
  userIdCheck: check('user_progress_user_id_check', sql`${t.userId} > 0 AND ${t.userId} <= ${MAX_SAFE_INTEGER}`),
  entryIdCheck: check('user_progress_entry_id_check', sql`length(${t.entryId}) BETWEEN 1 AND 80`),
  generationCheck: check('user_progress_generation_check', sql`${t.generation} BETWEEN 0 AND ${MAX_SAFE_INTEGER}`),
  streakCheck: check('user_progress_streak_check', sql`${t.correctStreak} BETWEEN 0 AND 5`),
  reviewCountCheck: check('user_progress_review_count_check', sql`${t.reviewCount} >= 1`),
  againCountCheck: check('user_progress_again_count_check', sql`${t.againCount} >= 0 AND ${t.againCount} <= ${t.reviewCount}`),
  lastResultCheck: check('user_progress_last_result_check', sql`${t.lastResult} IS NULL OR ${t.lastResult} IN ('remembered', 'again')`),
  timestampsCheck: check('user_progress_timestamps_check', sql`${t.lastReviewedAt} >= 0 AND ${t.dueAt} >= 0 AND ${t.createdAt} >= 0 AND ${t.updatedAt} >= 0`),
  revisionCheck: check('user_progress_revision_check', sql`${t.revision} BETWEEN 1 AND ${MAX_SAFE_INTEGER}`),
}));
