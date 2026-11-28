// node --test tests/cloud-sync.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { CloudSync, cloudDocId, normalizeCloudState } from '../src/core/CloudSync.js';

test('イベントの保存キー（日本語あり）を db のパスに使える名前にする', () => {
  const id = cloudDocId('2026.12.12-12.13_東京最宴祭3');
  assert.match(id, /^plan-[0-9a-f]{16}$/);
  assert.equal(id, cloudDocId('2026.12.12-12.13_東京最宴祭3'), '同じキーは同じ名前');
  assert.notEqual(id, cloudDocId('2026.12.12-12.13_東京最宴祭4'), '違うキーは違う名前');
});

test('保存された内容のうち、文字列の配列だけを使う', () => {
  assert.deepEqual(normalizeCloudState({ plan: ['a', 1, 'b'], excluded: 'x', updatedAt: 5 }),
    { plan: ['a', 'b'], excluded: [], updatedAt: 5 });
  assert.equal(normalizeCloudState(null), null);
});

test('claude.ai の外（window.claude が無い）では何もしない', async () => {
  const sync = new CloudSync();
  assert.equal(await sync.ready, false);
  assert.equal(await sync.load('e'), null);
});

test('本人の data/users/<id>/ に保存し、読み戻せる。連続した保存は 1 回にまとめる', async () => {
  const store = new Map();
  let writes = 0;
  const docRef = (path) => ({
    get: async () => ({ exists: store.has(path), data: () => store.get(path) }),
    set: async (body) => { writes++; store.set(path, body); }
  });
  globalThis.window = {
    claude: {
      use: async (name) => name === 'db'
        ? { collection: (c) => ({ doc: (d) => docRef(`${c}/${d}`) }) }
        : { id: async () => 'u1' }
    }
  };
  try {
    const sync = new CloudSync();
    assert.equal(await sync.ready, true);
    sync.save('ev', { plan: ['s1'], excluded: [] });
    sync.save('ev', { plan: ['s1', 's2'], excluded: ['T'] });
    await new Promise((r) => setTimeout(r, 800));
    await sync.writing;
    assert.equal(writes, 1);
    assert.deepEqual([...store.keys()], [`data/users/u1/${cloudDocId('ev')}`]);
    const back = await sync.load('ev');
    assert.deepEqual([back.plan, back.excluded], [['s1', 's2'], ['T']]);
  } finally {
    delete globalThis.window;
  }
});
