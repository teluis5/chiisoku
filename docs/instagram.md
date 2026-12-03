# Instagram投稿の埋め込み

記事のMDXから、公開投稿またはリールのURLを指定します。URLはInstagramの投稿画面から取得し、記事の内容と関連する投稿を選びます。

```mdx
import InstagramEmbed from '../../../components/InstagramEmbed.astro';

<InstagramEmbed url="https://www.instagram.com/p/投稿ID/" title="投稿内容を簡潔に説明" />
```

`url` は `https://www.instagram.com/p/投稿ID/` または `https://www.instagram.com/reel/投稿ID/` の形式を使用します。URLのクエリは埋め込みに引き継ぎません。公開状態や投稿者の埋め込み設定、閲覧環境により表示できない場合は、下の「Instagramで投稿を見る」リンクから確認できます。

新規記事では本文を `src/content/blog/<slug>/index.mdx` に置き、`src/data/news.ts` に同じslugの情報を登録します。実際の投稿URLと表示を確認してから公開してください。

## 新着確認の対象アカウント

利用者から指定されたプロフィール。`chiikawa_market` は重複を除いています。

- https://www.instagram.com/chiikawa_movie/
- https://www.instagram.com/chiikawa_kouhou/
- https://www.instagram.com/chiikawa_market/
- https://www.instagram.com/chiikawamgmg/
- https://www.instagram.com/ngntrtr00/
- https://www.instagram.com/ngnchiikawa/
- https://www.instagram.com/ngntrtr11/
- https://www.instagram.com/chiikawa.restaurant/
- https://www.instagram.com/chiikawa.bakery/
- https://www.instagram.com/chiikawa.ramen.buta/
- https://www.instagram.com/chiikawa.official.hk/

プロフィールURLは投稿URLではないため、そのまま `InstagramEmbed` に渡せません。記事に関係する公開投稿を確認し、個別の投稿URLを使います。

## 自動監視の状態

Windowsタスク `Chiisoku Instagram Monitor` が毎日8時とログオン時に `5_script/monitor_chiisoku_instagram.py` を実行します。PCが起動していない時間帯は実行されず、起動後に確認します。結果はローカルの `5_script/data/chiisoku_instagram/index.html`、履歴は同じ場所の `posts.json` に保存します。通知や記事の自動公開は行いません。

既存の `telu_side` 認証でMetaのBusiness Discoveryを利用し、各アカウントの直近25件を蓄積します。2026年12月3日の実行では11件中10件を取得でき、`chiikawa.official.hk` はAPIコード110で取得できませんでした。取得失敗は一覧に表示し、過去の取得履歴は残します。失敗したアカウントは手動で確認してください。全件取得時の終了コードは0、一部失敗時は1です。

InstagramのAPIは対象のアカウントや権限による制限があります。トークンの有効期限や権限変更、長期間の停止、1回の確認までに25件を超える投稿があった場合などは、欠落・取得失敗の可能性があります。レポートの取得状態と時刻を確認してください。

## 整理券情報の抽出

監視開始後に新しく取得したInstagram投稿で「整理券」を含む場合、定型ルールで抽出します。定型に一致しない場合はGemini APIへ送り、同じ項目の候補を作成します。元投稿とともに `5_script/data/chiisoku_instagram/ticket_candidates.jsonl` に保存し、結果はすべて確認待ちです。Geminiの失敗もエラーとして残します。既に取り込んだ投稿は自動的にさかのぼって処理しません。

利用者の指定により、X APIによる `@chiikawa_popup` の自動監視は停止中です。Windowsタスク `Chiisoku X Monitor` は無効化しています。以前の取得結果は `5_script/data/chiisoku_x/index.html` に残っています。

Xなどの投稿を手動で取り込む場合はUTF-8テキストに保存し、次のコマンドを実行します。

```powershell
python 5_script/chiisoku_ticket_extract.py --file 投稿本文.txt --source-url "投稿URL" --posted-at "2026-11-22T20:00:00+09:00"
```

投稿日時が不明なら `--posted-at` は省略します。その場合「明日」などの相対日付は確定しません。元の投稿と公式案内を確認してから、会場への紐付け・公開を手動で行います。会場の自動特定や記事への自動反映は行いません。APIキーはワークスペースの `.env` にある `GEMINI_API_KEY` を使います。既定モデルは `gemini-3.1-flash-lite` で、必要なら `CHIISOKU_GEMINI_MODEL` で変更できます。
