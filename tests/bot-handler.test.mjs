import assert from 'node:assert/strict';
import test from 'node:test';
import * as botHandler from '../tgcloud/lib/bot-handler.js';

function fakeApi(username = 'EnglishWordsBot') {
  const sent = [];
  return {
    sent,
    getMe: async () => ({ username }),
    sendMessage: async (message) => { sent.push(message); },
  };
}

test('private /start sends a launch button for the configured main Mini App', async () => {
  const api = fakeApi();
  const handler = botHandler.createMessageHandler(api);
  await handler({ chat: { id: 42, type: 'private' }, text: '/start' });

  assert.equal(api.sent.length, 1);
  assert.equal(api.sent[0].chat_id, 42);
  assert.match(api.sent[0].text, /EnglishWords/);
  assert.deepEqual(api.sent[0].reply_markup.inline_keyboard[0][0], {
    text: 'Открыть приложение',
    url: 'https://t.me/EnglishWordsBot?startapp',
  });
});

test('/help explains where to remove progress and accepts addressed commands', async () => {
  const api = fakeApi();
  const handler = botHandler.createMessageHandler(api);
  await handler({ chat: { id: 42, type: 'private' }, text: '/help@EnglishWordsBot' });

  assert.match(api.sent[0].text, /технические Telegram ID и generation остаются/i);
  assert.match(api.sent[0].text, /не полное удаление всех персональных данных/i);
  assert.equal(api.sent[0].reply_markup.inline_keyboard[0][0].url, 'https://t.me/EnglishWordsBot?startapp');
});

test('handler ignores non-private chats, unrelated text and never emits an invalid app link', async () => {
  const api = fakeApi('');
  const handler = botHandler.createMessageHandler(api);
  await handler({ chat: { id: -100, type: 'group' }, text: '/start' });
  await handler({ chat: { id: 42, type: 'private' }, text: 'hello' });
  await handler({ chat: { id: 42, type: 'private' }, text: '/start' });

  assert.equal(api.sent.length, 1);
  assert.equal(api.sent[0].reply_markup, undefined);
  assert.match(api.sent[0].text, /профиля бота/);
});
