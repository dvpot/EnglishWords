import test from 'node:test';
import assert from 'node:assert/strict';
import { hasSpeechVoice, speak } from '../app/src/speech.js';

function restoreGlobal(name, descriptor) {
  if (descriptor) Object.defineProperty(globalThis, name, descriptor);
  else delete globalThis[name];
}

test('speech gracefully reports unsupported browser APIs', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  globalThis.window = {};
  t.after(() => restoreGlobal('window', descriptor));
  assert.equal(speak('hello', 'en-US'), false);
});

test('browser speech uses the requested matching voice and cancels prior speech', (t) => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const oldUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance');
  const state = { spoken: null, cancelled: 0 };
  const voice = { lang: 'en-US', name: 'US English' };
  const Utterance = class {
    constructor(text) { this.text = text; }
  };
  globalThis.window = {
    SpeechSynthesisUtterance: Utterance,
    speechSynthesis: {
      getVoices: () => [{ lang: 'ru-RU', name: 'Russian' }, voice],
      cancel: () => { state.cancelled += 1; },
      speak: (utterance) => { state.spoken = utterance; },
    },
  };
  globalThis.SpeechSynthesisUtterance = Utterance;
  t.after(() => {
    restoreGlobal('window', oldWindow);
    restoreGlobal('SpeechSynthesisUtterance', oldUtterance);
  });

  assert.equal(speak('book', 'en-US'), true);
  assert.equal(state.spoken.text, 'book');
  assert.equal(state.spoken.lang, 'en-US');
  assert.equal(state.spoken.voice, voice);
  assert.equal(state.cancelled, 1);
});

test('speech still uses the requested language when voice metadata is unavailable', (t) => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const oldUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance');
  let spoken;
  const Utterance = class {
    constructor(text) { this.text = text; }
  };
  globalThis.window = {
    SpeechSynthesisUtterance: Utterance,
    speechSynthesis: {
      getVoices: () => { throw new Error('voice list unavailable'); },
      cancel() {},
      speak(utterance) { spoken = utterance; },
    },
  };
  globalThis.SpeechSynthesisUtterance = Utterance;
  t.after(() => {
    restoreGlobal('window', oldWindow);
    restoreGlobal('SpeechSynthesisUtterance', oldUtterance);
  });

  assert.equal(speak('дом', 'ru-RU'), true);
  assert.equal(spoken.lang, 'ru-RU');
  assert.equal(spoken.voice, undefined);
});

test('listening mode is unavailable without an en-US voice and never falls back to another language', (t) => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const oldUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance');
  let spoken = 0;
  const Utterance = class {
    constructor(text) { this.text = text; }
  };
  globalThis.window = {
    SpeechSynthesisUtterance: Utterance,
    speechSynthesis: {
      getVoices: () => [{ lang: 'en-GB', name: 'British English', localService: true }],
      cancel() {},
      speak() { spoken += 1; },
    },
  };
  globalThis.SpeechSynthesisUtterance = Utterance;
  t.after(() => {
    restoreGlobal('window', oldWindow);
    restoreGlobal('SpeechSynthesisUtterance', oldUtterance);
  });

  assert.equal(hasSpeechVoice('en-US'), false);
  assert.equal(speak('read', 'en-US', { requireVoice: true, localOnly: true }), false);
  assert.equal(spoken, 0);
});

test('listening mode uses an available en-US voice after an explicit play action', (t) => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const oldUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance');
  let spoken;
  const voice = { lang: 'en-US', name: 'US English', localService: true };
  const Utterance = class {
    constructor(text) { this.text = text; }
  };
  globalThis.window = {
    SpeechSynthesisUtterance: Utterance,
    speechSynthesis: {
      getVoices: () => [voice],
      cancel() {},
      speak(utterance) { spoken = utterance; },
    },
  };
  globalThis.SpeechSynthesisUtterance = Utterance;
  t.after(() => {
    restoreGlobal('window', oldWindow);
    restoreGlobal('SpeechSynthesisUtterance', oldUtterance);
  });

  assert.equal(hasSpeechVoice('en-US', { localOnly: true }), true);
  assert.equal(speak('read', 'en-US', { requireVoice: true, localOnly: true }), true);
  assert.equal(spoken.text, 'read');
  assert.equal(spoken.lang, 'en-US');
  assert.equal(spoken.voice, voice);
});

test('listening rejects remote or unknown en-US voices', (t) => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const oldUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance');
  let spoken = 0;
  const Utterance = class {
    constructor(text) { this.text = text; }
  };
  globalThis.window = {
    SpeechSynthesisUtterance: Utterance,
    speechSynthesis: {
      getVoices: () => [
        { lang: 'en-US', name: 'Remote English', localService: false },
        { lang: 'en-US', name: 'Unclassified English' },
      ],
      cancel() {},
      speak() { spoken += 1; },
    },
  };
  globalThis.SpeechSynthesisUtterance = Utterance;
  t.after(() => {
    restoreGlobal('window', oldWindow);
    restoreGlobal('SpeechSynthesisUtterance', oldUtterance);
  });

  assert.equal(hasSpeechVoice('en-US', { localOnly: true }), false);
  assert.equal(speak('read', 'en-US', { requireVoice: true, localOnly: true }), false);
  assert.equal(spoken, 0);
});

test('speech forwards asynchronous utterance failures to the caller', (t) => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const oldUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance');
  const voice = { lang: 'en-US', localService: true };
  let spoken;
  let failure;
  const Utterance = class {
    constructor(text) { this.text = text; }
  };
  globalThis.window = {
    SpeechSynthesisUtterance: Utterance,
    speechSynthesis: {
      getVoices: () => [voice],
      cancel() {},
      speak(utterance) { spoken = utterance; },
    },
  };
  globalThis.SpeechSynthesisUtterance = Utterance;
  t.after(() => {
    restoreGlobal('window', oldWindow);
    restoreGlobal('SpeechSynthesisUtterance', oldUtterance);
  });

  assert.equal(speak('read', 'en-US', {
    requireVoice: true,
    localOnly: true,
    onError: (event) => { failure = event.error; },
  }), true);
  spoken.onerror({ error: 'synthesis-failed' });
  assert.equal(failure, 'synthesis-failed');
});
