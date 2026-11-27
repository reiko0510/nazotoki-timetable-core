// node --test tests/event-source.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { eventDataPath, isEventSlug } from '../src/core/EventSource.js';
import { eventTemplate, redirectPage } from '../scripts/new-event.mjs';

test('?event=<スラッグ> は public/events/<スラッグ>.json を指す', () => {
  assert.equal(eventDataPath('t-saien3'), './events/t-saien3.json');
  assert.equal(eventDataPath('fes_2027'), './events/fes_2027.json');
});

test('付いていない・default・決まりに合わないスラッグは null（今までどおり data.json）', () => {
  for (const v of [null, undefined, '', 'default', '../data', 'a/b', 'Fes', 'ふぇす', '-x', 'a.json', 'x'.repeat(65)]) {
    assert.equal(eventDataPath(v), null, String(v));
  }
  assert.equal(isEventSlug('a'), true);
});

test('ひな形はアプリが読む形（config と空の shows）', () => {
  const t = eventTemplate('テスト謎フェス');
  assert.equal(t.config['イベント名'], 'テスト謎フェス');
  assert.deepEqual(t.shows, []);
});

test('転送ページは ?event=<スラッグ> へ送り、イベント名をエスケープする', () => {
  const html = redirectPage('t-saien3', '<謎>&');
  assert.match(html, /url=\.\.\/\?event=t-saien3/);
  assert.match(html, /&lt;謎&gt;&amp;/);
  assert.doesNotMatch(html, /<謎>/);
});
