import { ProgressError } from './progress-domain.js';

const PUBLIC_MESSAGES = Object.freeze({
  INVALID_INPUT: 'Некорректные данные запроса.',
  UNAUTHORIZED: 'Не удалось подтвердить пользователя Telegram.',
  REVISION_CONFLICT: 'Прогресс изменился. Обновите карточку и повторите действие.',
  GENERATION_CONFLICT: 'Прогресс изменился. Обновите состояние перед повторным удалением.',
  GENERATION_LIMIT: 'Не удалось сбросить прогресс. Обратитесь в поддержку.',
  CLEANUP_PENDING: 'Прогресс скрыт, но очистка старых записей не завершена. Повторите запрос удаления.',
  PROGRESS_CHANGED: 'Прогресс изменился. Повторите запрос.',
  STORAGE_ERROR: 'Не удалось прочитать прогресс. Повторите попытку.',
});

export function createEndpointHandler(api, method, EndpointError) {
  if (typeof api?.[method] !== 'function' || typeof EndpointError !== 'function') {
    throw new TypeError('Progress endpoint and EndpointError constructor are required');
  }

  return async function endpoint(input, ctx) {
    try {
      return await api[method](input, ctx);
    } catch (error) {
      if (!(error instanceof ProgressError)) throw error;
      const description = PUBLIC_MESSAGES[error.code] ?? 'Не удалось обработать запрос.';
      throw new EndpointError(description, { code: error.code });
    }
  };
}
