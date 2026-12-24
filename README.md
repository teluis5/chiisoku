# ちい速

ちいかわのニュースを紹介する非公式サイト。記事データは `src/data/news.ts` で管理し、お気に入りはブラウザの localStorage に保存する。

## 状況

初期実装。端末間同期やユーザー認証は未実装。

## 開発

Node.js 22.12 以上で `npm ci`、`npm run dev`。公開先は Cloudflare Workers + Static Assets。`main` へのプッシュを Cloudflare Workers Builds が検知し、Node.js 24 で `npm run build` の後、`npx cf deploy ./dist` でデプロイする。サイトの更新後は Cloudflare のビルド結果と公開ページを確認する。

将来の同期機能を導入する際は、認証方式、データ保存先と削除方法、プライバシー表記を決める。

コード・公開データ・記事・自動化を変更したら、公開前に独立レビューを行う。手順は [ちいそくの独立レビュー手順](docs/independent-review-process.md) を参照。Codex向けのプロジェクト指示はローカルの `AGENTS.md` にある。

訳文の登録・確認・書き出しには [多言語対応の翻訳管理](docs/multilingual.md) を参照。

## カレンダーと通知

発売・イベント予定は `src/data/events.ts` に追加し、`category` に `発売` または `イベント` を指定する。`start` と `end` は日本時間の暦日（YYYY-MM-DD）で、終了日を含む。ニュースとイベントは `/feed.json` に出力され、通知 Worker が定期的に参照する。

ブラウザ通知の購読・配信は `notify.chiisoku.com` の別 Worker（ソース: `src/server/push-worker.js`）と D1 `chiisoku-push` で処理する。サイトの静的ファイルは Workers Builds で更新されるが、通知 Worker は別途デプロイが必要。通知用の VAPID 秘密鍵を再生成すると既存購読が使えなくなるため、更新時は既存のシークレットと D1 バインディングを維持する。新着ニュースおよび翌日開始の予定を定期処理で検出する。配信の遅延やブラウザ・OS 側の制限により、通知の到着は保証されない。

全会場の整理券通知をオンにした端末には、整理券ナビで開始時刻を確認できた事前受付を通知する。会場とシリーズの組み合わせごとに事前受付を繰り返し通知するか設定でき、当日受付は選んだ日本時間の日付だけが対象。サイトが生成する `/ticket-notification-schedule.json` を通知 Worker が参照するため、新しい受付をサイトに反映すると全会場の通知にも反映される。個別登録と重なる受付の重複を防ぎ、全会場設定では同時刻の受付を1件にまとめる。

## 読者のグッズ投稿

読者はグッズの写真や感想、購入場所ごとの在庫目撃情報を送信できる。運営が確認した投稿を掲載する。投稿機能は専用のCloudflare WorkerとD1を使う。設定手順は [読者投稿の運用手順](docs/community-posting.md) を参照。
