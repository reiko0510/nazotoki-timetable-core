/**
 * 選んだ予定・除外した公演を、claude.ai の Artifact のデータベース（db）にも保存する。
 *
 * localStorage は claude.ai の中では消えることがある（アプリでの表示・再読み込みなど）ため、
 * 本人だけが読み書きできる `data/users/<自分のid>/` に控えを置き、開いたときに戻す。
 * Artifact の外（手元・GitHub Pages）では window.claude が無いので、何もしない（今までどおり）。
 *
 * 公開時に `capabilities: {db: {}, user: {}}` を宣言する必要がある。
 */

/** イベントの保存キー（日本語を含む）を、db のパスに使える文字だけの名前にする */
export function cloudDocId(eventId) {
  const s = String(eventId || 'default');
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0;
  }
  return `plan-${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/** 保存された内容を、アプリで使える形に整える（壊れた値は捨てる） */
export function normalizeCloudState(data) {
  if (!data || typeof data !== 'object') return null;
  const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  return {
    plan: strings(data.plan),
    excluded: strings(data.excluded),
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0
  };
}

export class CloudSync {
  constructor() {
    this.ref = null;
    this.ready = this._init();
    this.pending = null;
    this.timer = null;
    this.writing = Promise.resolve();
  }

  async _init() {
    try {
      const claude = typeof window !== 'undefined' ? window.claude : undefined;
      if (!claude || typeof claude.use !== 'function') return false;
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      if (!db || !user) return false;
      const uid = await user.id();
      if (!uid) return false;
      this.db = db;
      this.uid = uid;
      return true;
    } catch (e) {
      console.warn('CloudSync を使えません:', e);
      return false;
    }
  }

  _doc(eventId) {
    return this.db.collection(`data/users/${this.uid}`).doc(cloudDocId(eventId));
  }

  /** 保存済みの内容。使えない・まだ無いときは null */
  async load(eventId) {
    if (!(await this.ready)) return null;
    try {
      const snap = await this._doc(eventId).get();
      return snap.exists ? normalizeCloudState(snap.data()) : null;
    } catch (e) {
      console.warn('CloudSync の読み込みに失敗しました:', e);
      return null;
    }
  }

  /** 連続した操作はまとめて 1 回だけ書く（同じ文書へは一度に 1 つずつ） */
  save(eventId, { plan, excluded }) {
    this.pending = { eventId, body: { plan: [...plan], excluded: [...excluded], updatedAt: Date.now() } };
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this._flush(), 700);
  }

  _flush() {
    const job = this.pending;
    this.pending = null;
    if (!job) return;
    this.writing = this.writing.then(async () => {
      if (!(await this.ready)) return;
      try {
        await this._doc(job.eventId).set(job.body);
      } catch (e) {
        console.warn('CloudSync の保存に失敗しました:', e);
      }
    });
  }
}
