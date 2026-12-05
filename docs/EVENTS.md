# 複数のイベントを 1 つのリポジトリで持つ

イベントごとのデータを `public/events/<スラッグ>.json` に置き、`?event=<スラッグ>` で開き分ける。
アプリ本体（`src/`）は全イベントで共通なので、改良はすべてのイベントのページにそのまま効く。

## 新しいイベントを足す

```bash
node scripts/new-event.mjs t-saien3 "イベント名"
```

| 作られるもの | 中身 |
|---|---|
| `public/events/<スラッグ>.json` | `config` と空の `shows[]` のひな形。ここを埋める |
| `public/<スラッグ>/index.html` | 短い URL `/<スラッグ>/` から `?event=<スラッグ>` へ転送するページ |

- スラッグは英小文字・数字・ハイフン・アンダースコア（最大 64 文字）。`sample` などの予約済みの名前は使えない
- すでにファイルがあれば上書きしない
- JSON の形（`config` のキー、`shows[]` の列名）は `public/data.json` と同じ。開始時刻・日程の書き方は README の「データ設定」を参照

## 開き方

| 場所 | URL |
|---|---|
| 手元（`npm run dev`） | `http://localhost:5173/?event=<スラッグ>` |
| 公開後（GitHub Pages） | `…/<スラッグ>/` または `…/?event=<スラッグ>` |

- 開発サーバーでは `/<スラッグ>/` の転送ページが効かない（`/sample/` と同じ）。`npm run build && npx vite preview` か公開後に確かめる
- 公開は `main` へのマージで行われる（`.github/workflows/deploy.yml`）

## 仕組み

- `src/core/EventSource.js` の `eventDataPath` がスラッグから JSON の場所を決める。決まりに合わない値はパスに使わない
- `src/main.js` の `fetchLatestRawData` は、`?event=` があればまずそのイベントの JSON を読み、読めなければ今までどおり `data.json` → GAS → モックの順
- 端末に保存する予定・キャッシュは `?event=` の値ごとに分かれるので、イベントどうしで混ざらない
- `?event=` を付けなければ、今までどおり `data.json` を読む（既存の運用は変わらない）

## 検査

```bash
node --test tests/event-source.test.js
```

## 注意

- 公演ビジュアル（ポスター）の URL は、権利者の了承があるものだけを入れる。無ければ空欄で「NoVisual」表示になる
- `config` の `GitHubリポジトリ` は主催スプシから `data.json` を書き換えるための設定。手で JSON を書くイベントでは入れない

## claude.ai の非公開ページ（Artifact）で使うとき

- ページの URL にクエリを付けられないので、イベントの JSON を `data.json` として一緒に載せる
- 予定と除外した公演は、localStorage に加えて Artifact の db（本人だけが読める `data/users/<id>/`）にも保存する（`src/core/CloudSync.js`）。claude.ai の中では localStorage が消えることがあるため。公開時に `capabilities: {db: {}, user: {}}` を宣言する
- claude.ai の外（手元・GitHub Pages）では `window.claude` が無いので、今までどおり localStorage だけ

## 残り枚数（任意）

- 公演の行に列「残数」（数字）を入れると、タイムテーブルの枠の右下に「残N枚」と出る（1枚以下は赤）。空欄なら何も出ない。売り切れは今までどおり「完売設定」で SOLD OUT

## 予約済みの回（任意・個人用）

- 公演の行に列「予約済み」（値があれば真）を入れると、その回は開いたときに必ず予定に入り、枠に「予約済」、予定一覧に「予約済」と出る（予約ページのボタンの代わり）
- 個人の予約なので、公開するデータには入れない。非公開ページのデータにだけ入れる
