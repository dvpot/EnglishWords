import { ProgressError } from './progress-domain.js';

const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;

const ENSURE_GENERATION = `
  INSERT INTO progress_generations (user_id, generation, updated_at)
  VALUES (:user_id, 0, :now)
  ON CONFLICT (user_id) DO NOTHING`;

const READ_GENERATION = `
  SELECT generation
  FROM progress_generations
  WHERE user_id = :user_id`;

const READ_PROGRESS = `
  SELECT
    entry_id AS entryId,
    generation,
    correct_streak AS correctStreak,
    review_count AS reviewCount,
    again_count AS againCount,
    last_result AS lastResult,
    last_reviewed_at AS lastReviewedAt,
    due_at AS dueAt,
    revision,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM user_progress
  WHERE user_id = :user_id AND generation = :generation
  ORDER BY entry_id`;

const UPSERT_REVIEW = `
  INSERT INTO user_progress (
    user_id,
    entry_id,
    generation,
    correct_streak,
    review_count,
    again_count,
    last_result,
    last_reviewed_at,
    due_at,
    revision,
    created_at,
    updated_at
  )
  SELECT
    :user_id,
    :entry_id,
    current_generation.generation,
    CASE WHEN :result = 'remembered' THEN 1 ELSE 0 END,
    1,
    CASE WHEN :result = 'again' THEN 1 ELSE 0 END,
    :result,
    :now,
    :now + CASE WHEN :result = 'again' THEN 600 ELSE 86400 END,
    1,
    :now,
    :now
  FROM progress_generations AS current_generation
  WHERE current_generation.user_id = :user_id
    AND current_generation.generation = :expected_generation
    AND (
      :expected_revision = 0
      OR EXISTS (
        SELECT 1
        FROM user_progress AS expected_progress
        WHERE expected_progress.user_id = :user_id
          AND expected_progress.entry_id = :entry_id
          AND expected_progress.generation = current_generation.generation
          AND expected_progress.revision = :expected_revision
      )
    )
  ON CONFLICT (user_id, entry_id) DO UPDATE SET
    generation = excluded.generation,
    correct_streak = CASE
      WHEN user_progress.generation <> excluded.generation THEN excluded.correct_streak
      WHEN excluded.last_result = 'again' THEN 0
      ELSE MIN(user_progress.correct_streak + 1, 5)
    END,
    review_count = CASE
      WHEN user_progress.generation <> excluded.generation THEN excluded.review_count
      ELSE user_progress.review_count + 1
    END,
    again_count = CASE
      WHEN user_progress.generation <> excluded.generation THEN excluded.again_count
      ELSE user_progress.again_count + CASE WHEN excluded.last_result = 'again' THEN 1 ELSE 0 END
    END,
    last_result = excluded.last_result,
    last_reviewed_at = excluded.last_reviewed_at,
    due_at = CASE
      WHEN user_progress.generation <> excluded.generation THEN excluded.due_at
      ELSE excluded.last_reviewed_at + CASE
        WHEN excluded.last_result = 'again' THEN 600
        WHEN MIN(user_progress.correct_streak + 1, 5) = 1 THEN 86400
        WHEN MIN(user_progress.correct_streak + 1, 5) = 2 THEN 259200
        WHEN MIN(user_progress.correct_streak + 1, 5) = 3 THEN 604800
        WHEN MIN(user_progress.correct_streak + 1, 5) = 4 THEN 1209600
        ELSE 2592000
      END
    END,
    revision = CASE
      WHEN user_progress.generation <> excluded.generation THEN excluded.revision
      ELSE user_progress.revision + 1
    END,
    created_at = CASE
      WHEN user_progress.generation <> excluded.generation THEN excluded.created_at
      ELSE user_progress.created_at
    END,
    updated_at = excluded.updated_at
  WHERE
    (user_progress.generation <> excluded.generation AND :expected_revision = 0)
    OR (
      user_progress.generation = excluded.generation
      AND user_progress.revision = :expected_revision
      AND :expected_revision > 0
      AND user_progress.revision < ${MAX_SAFE_INTEGER}
    )
  RETURNING
    user_id AS userId,
    entry_id AS entryId,
    generation,
    correct_streak AS correctStreak,
    review_count AS reviewCount,
    again_count AS againCount,
    last_result AS lastResult,
    last_reviewed_at AS lastReviewedAt,
    due_at AS dueAt,
    revision,
    created_at AS createdAt,
    updated_at AS updatedAt`;

const ADVANCE_GENERATION = `
  UPDATE progress_generations
  SET generation = generation + 1, updated_at = :now
  WHERE user_id = :user_id
    AND generation = :expected_generation
    AND generation < ${MAX_SAFE_INTEGER}
  RETURNING generation`;

const DELETE_OLD_PROGRESS = `
  DELETE FROM user_progress
  WHERE user_id = :user_id AND generation < :generation`;

function assertUserId(userId) {
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new ProgressError('UNAUTHORIZED');
}

function assertTimestamp(now) {
  if (!Number.isSafeInteger(now) || now < 0) throw new ProgressError('INVALID_INPUT');
}

function aliases(userId, now) {
  return { ':user_id': userId, ':now': now };
}

export function createProgressStore(db) {
  if (!db || typeof db.run !== 'function' || typeof db.get !== 'function' || typeof db.all !== 'function') {
    throw new TypeError('A Telegram Serverless compatible db adapter is required');
  }

  async function ensureGeneration(userId, now) {
    assertUserId(userId);
    assertTimestamp(now);
    await db.run(ENSURE_GENERATION, aliases(userId, now));
  }

  async function getSnapshot(userId, now = Math.floor(Date.now() / 1000)) {
    await ensureGeneration(userId, now);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const before = await db.get(READ_GENERATION, { ':user_id': userId });
      if (!before || !Number.isSafeInteger(before.generation)) throw new ProgressError('STORAGE_ERROR');
      const entries = await db.all(READ_PROGRESS, { ':user_id': userId, ':generation': before.generation });
      const after = await db.get(READ_GENERATION, { ':user_id': userId });
      if (after?.generation === before.generation) return { generation: before.generation, entries };
    }
    throw new ProgressError('PROGRESS_CHANGED');
  }

  async function saveReview({ userId, entryId, result, expectedRevision, expectedGeneration, now = Math.floor(Date.now() / 1000) }) {
    assertUserId(userId);
    assertTimestamp(now);
    if (typeof entryId !== 'string' || entryId.length < 1 || entryId.length > 80) throw new ProgressError('INVALID_INPUT');
    if (result !== 'remembered' && result !== 'again') throw new ProgressError('INVALID_INPUT');
    if (!Number.isSafeInteger(expectedGeneration) || expectedGeneration < 0) throw new ProgressError('INVALID_INPUT');
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= MAX_SAFE_INTEGER) {
      throw new ProgressError('INVALID_INPUT');
    }

    await ensureGeneration(userId, now);
    const parameters = {
      ':user_id': userId,
      ':entry_id': entryId,
      ':result': result,
      ':expected_revision': expectedRevision,
      ':expected_generation': expectedGeneration,
      ':now': now,
    };
    const resultRow = (await db.run(UPSERT_REVIEW, parameters)).rows?.[0];
    if (!resultRow) throw new ProgressError('REVISION_CONFLICT');
    return resultRow;
  }

  async function clearProgress({ userId, expectedGeneration, retryCleanupOnly = false, now = Math.floor(Date.now() / 1000) }) {
    assertUserId(userId);
    assertTimestamp(now);
    if (!Number.isSafeInteger(expectedGeneration) || expectedGeneration < 0) throw new ProgressError('INVALID_INPUT');
    if (typeof retryCleanupOnly !== 'boolean') throw new ProgressError('INVALID_INPUT');
    await ensureGeneration(userId, now);
    let generation;
    let alreadyApplied = retryCleanupOnly;
    if (retryCleanupOnly) {
      const current = await db.get(READ_GENERATION, { ':user_id': userId });
      if (!current || !Number.isSafeInteger(current.generation)) throw new ProgressError('STORAGE_ERROR');
      if (current.generation <= expectedGeneration) throw new ProgressError('GENERATION_CONFLICT');
      generation = current.generation;
    } else {
      const changed = (await db.run(ADVANCE_GENERATION, {
        ':user_id': userId,
        ':expected_generation': expectedGeneration,
        ':now': now,
      })).rows?.[0];
      alreadyApplied = false;
      if (changed && Number.isSafeInteger(changed.generation)) {
        generation = changed.generation;
      } else {
        const current = await db.get(READ_GENERATION, { ':user_id': userId });
        if (!current || !Number.isSafeInteger(current.generation)) throw new ProgressError('STORAGE_ERROR');
        if (current.generation === expectedGeneration && current.generation >= MAX_SAFE_INTEGER) {
          throw new ProgressError('GENERATION_LIMIT');
        }
        if (expectedGeneration < MAX_SAFE_INTEGER && current.generation === expectedGeneration + 1) {
          generation = current.generation;
          alreadyApplied = true;
        } else {
          throw new ProgressError('GENERATION_CONFLICT');
        }
      }
    }

    let removed;
    try {
      removed = await db.run(DELETE_OLD_PROGRESS, {
        ':user_id': userId,
        ':generation': generation,
      });
    } catch {
      throw new ProgressError('CLEANUP_PENDING');
    }
    return { generation, deleted: removed.rowsAffected, alreadyApplied };
  }

  return Object.freeze({ getSnapshot, saveReview, clearProgress });
}
