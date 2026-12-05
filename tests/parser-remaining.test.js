// node --test tests/parser-remaining.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { Parser } from '../src/core/Parser.js';

test('列「残数」を数として読む。空欄や数でない値は表示しない（null）', () => {
  assert.equal(Parser.parseRemaining('3'), 3);
  assert.equal(Parser.parseRemaining(0), 0);
  assert.equal(Parser.parseRemaining('１２'), 12);
  for (const v of ['', null, undefined, '-', '少', '3枚']) assert.equal(Parser.parseRemaining(v), null, String(v));
});

test('公演の正規化で remaining に入る（列が無いデータは null のまま）', () => {
  assert.equal(Parser.normalizeShow({ '開始時間(hh:mm)': '10:00', '所要時間(分)': '30', '残数': '2' }, 0).remaining, 2);
  assert.equal(Parser.normalizeShow({ '開始時間(hh:mm)': '10:00', '所要時間(分)': '30' }, 0).remaining, null);
});

test('列「予約済み」に値があれば isReserved（空欄・FALSE などは false）', () => {
  const n = (v) => Parser.normalizeShow({ '開始時間(hh:mm)': '10:00', '所要時間(分)': '30', '予約済み': v }, 0).isReserved;
  assert.equal(n('予約済み'), true);
  assert.equal(n('TRUE'), true);
  for (const v of ['', 'FALSE', 'off', undefined]) assert.equal(n(v), false, String(v));
});
