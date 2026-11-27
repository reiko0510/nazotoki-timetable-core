/**
 * 1 つのリポジトリで複数のイベントを持つための、データの置き場所の決まり。
 *
 * `?event=<スラッグ>` で開くと `public/events/<スラッグ>.json` を読む。
 * スラッグは英小文字・数字・ハイフン・アンダースコアだけ（パスの外へ出られないようにする）。
 * 決まりに合わないとき・付いていないときは null（今までどおり data.json を読む）。
 */
const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export function isEventSlug(value) {
  return typeof value === 'string' && SLUG_RE.test(value);
}

export function eventDataPath(eventParam) {
  if (!isEventSlug(eventParam) || eventParam === 'default') return null;
  return `./events/${eventParam}.json`;
}
