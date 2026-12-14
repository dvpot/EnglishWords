import { api } from 'sdk';
export default async function (message) {
  if (message.chat?.type !== 'private' || !/^\/start(?:\s|$)/.test(message.text ?? '')) return;
  await api.sendMessage({ chat_id: message.chat.id, text: 'EnglishWords — изучение английских слов. Откройте мини-приложение через меню бота.' });
}
