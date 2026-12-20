const COMMAND_PATTERN = /^\/(start|help)(?:@[A-Za-z0-9_]+)?(?:\s|$)/i;

function isBotUsername(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_]{5,32}$/.test(value);
}

export function createMessageHandler(api) {
  if (!api || typeof api.getMe !== 'function' || typeof api.sendMessage !== 'function') {
    throw new TypeError('Telegram Bot API methods are required');
  }

  return async function handleMessage(message) {
    if (message?.chat?.type !== 'private' || typeof message.text !== 'string') return;
    const match = COMMAND_PATTERN.exec(message.text);
    if (!match) return;

    const command = match[1].toLowerCase();
    const bot = await api.getMe();
    const appLink = isBotUsername(bot?.username) ? `https://t.me/${bot.username}?startapp` : null;
    const startText = appLink
      ? 'EnglishWords — карточки для изучения английских слов. Откройте мини-приложение кнопкой ниже.'
      : 'EnglishWords — карточки для изучения английских слов. Откройте приложение из профиля бота или кнопки меню.';
    const helpText = `${appLink
      ? 'Откройте EnglishWords кнопкой ниже или через меню бота. '
      : 'Откройте EnglishWords через профиль или меню бота. '
    }Кнопка очистки удаляет карточки и оценки. Для защиты от запоздавших запросов технические Telegram ID и generation остаются; это не полное удаление всех персональных данных.`;
    const reply = {
      chat_id: message.chat.id,
      text: command === 'help' ? helpText : startText,
    };

    if (appLink) {
      reply.reply_markup = {
        inline_keyboard: [[{ text: 'Открыть приложение', url: appLink }]],
      };
    }

    await api.sendMessage(reply);
  };
}
