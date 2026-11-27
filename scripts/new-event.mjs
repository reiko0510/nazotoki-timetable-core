#!/usr/bin/env node
/**
 * 新しいイベントの置き場所を作る。
 *
 *   node scripts/new-event.mjs <スラッグ> ["イベント名"]
 *
 * 作るもの（すでにあれば上書きしない）：
 *   public/events/<スラッグ>.json … イベントのデータ（config と shows[] のひな形）
 *   public/<スラッグ>/index.html  … 短い URL（/<スラッグ>/）から ?event=<スラッグ> へ転送するページ
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isEventSlug } from '../src/core/EventSource.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RESERVED = new Set(['events', 'sample', 'sample2', 'samples', 'sample-posters', 'screenshots', 'venue', 'venues', 'assets', 'default']);

export function eventTemplate(title) {
  return {
    config: {
      'イベント名': title,
      'サブタイトル': '',
      '開催日(YYYYMMDD)': '',
      '開催日数': '1',
      '1日目のラベル': '',
      '2日目のラベル': '',
      '3日目のラベル': '',
      '開始時間(hh:mm)': '10:00',
      '終了時間(hh:mm)': '20:00',
      'タイムテーブルの刻み幅(分)': '10',
      'タイムテーブルメインカラー': '#5b21b6',
      'タイムテーブルアクセントカラー': '#facc15',
      '0分移動可否': '0分移動OK',
      '完売公演の選択可否': '選択OK',
      'SNSハッシュタグ': '',
      'SNSシェアテキスト': '',
      'ヘッダー画像URL': '',
      'ロゴ画像URL': '',
      '非公開モード': 'OFF',
      '非公開モード:準備中メッセージ': '',
      '会場マップURL': '',
      '効果測定GAS URL': '',
      'GA4測定ID': ''
    },
    shows: []
  };
}

export function redirectPage(slug, title) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${esc(title)}｜謎解きタイムテーブル</title>
  <!-- /${slug}/ → public/events/${slug}.json を表示するページへ転送 -->
  <meta http-equiv="refresh" content="0; url=../?event=${slug}">
  <script>location.replace('../?event=${slug}' + location.search.replace(/^\\?/, '&') + location.hash);</script>
</head>
<body>
  <p><a href="../?event=${slug}">タイムテーブルを開く</a></p>
</body>
</html>
`;
}

function main() {
  const [slug, title = slug] = process.argv.slice(2);
  if (!isEventSlug(slug) || RESERVED.has(slug)) {
    console.error('使い方: node scripts/new-event.mjs <スラッグ> ["イベント名"]');
    console.error('スラッグは英小文字・数字・ハイフン・アンダースコア（例: t-saien3）。予約済みの名前は使えません。');
    process.exit(1);
  }
  const files = [
    [join(ROOT, 'public/events', `${slug}.json`), JSON.stringify(eventTemplate(title), null, 2) + '\n'],
    [join(ROOT, 'public', slug, 'index.html'), redirectPage(slug, title)]
  ];
  for (const [path, body] of files) {
    if (existsSync(path)) { console.log(`そのまま: ${path}（すでにあります）`); continue; }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body);
    console.log(`作成: ${path}`);
  }
  console.log(`\n開き方: npm run dev → http://localhost:5173/?event=${slug}（公開後は /${slug}/ でも開けます）`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
