# 読者のグッズ投稿

`/community/` で公開投稿を表示し、`/community/submit/` から写真・感想・グッズ・購入場所ごとの在庫目撃情報を受け付ける。投稿は運営が審査してから公開する。`/community/review/` は審査画面。

## 公開条件と在庫の扱い

- 投稿フォームではニックネームと商品選択を任意とし、写真・感想・写真掲載への同意を必須にする。
- 在庫状況を選んだ場合は、店舗または販売先の記入も必須。投稿に記載された購入場所で見た時点の情報として掲載し、別の販売先の在庫を示すものとして扱わない。
- 商品IDだけを投稿データに保存し、公開ページは現在の商品カタログから表示名を引く。楽天・Amazonの商品リンクや販売条件は投稿データへコピーしない。
- 写真はブラウザーで最大辺1200pxのWebPに変換し、画像メタデータを落としてから送信する。APIは画像実体を検査し、1MBを超える画像を拒否する。縮小写真は投稿用D1のBLOB列に保存する。
- Turnstile確認と運営審査の両方を通った投稿だけ公開する。投稿本文はHTMLとして解釈せず、プレーンテキストで表示する。
- 審査待ち・却下データは30日後にWorkerの定期処理で削除する。公開済み投稿の削除は審査画面とお問い合わせから受け付ける。

## Cloudflare の準備

この機能は静的サイトだけでは動作せず、専用の D1 と Worker が必要。既存の `chiisoku-push` D1 や通知 Worker は使わない。写真は最大1MBに縮小し、投稿用D1に保存するためR2の有効化は不要。

1. 投稿用 D1 `chiisoku-community` と初期テーブル・索引は作成済み。ID は `workers/community/wrangler.toml` に記載済み。DBを再作成する場合は `workers/community/` から `npx wrangler d1 migrations apply chiisoku-community --remote` を実行する。
2. Turnstile に `chiisoku.com` を登録済み。公開サイトキーと Worker URL は `src/data/community-config.ts` に設定する。
3. Worker `chiisoku-community` に D1 をバインドし、`TURNSTILE_SECRET` と `ADMIN_TOKEN` を秘密情報として設定する。秘密情報はリポジトリに保存しない。
4. Worker を更新するときは `workers/community/` から `npx wrangler deploy` を実行し、D1 バインドと秘密情報を確認する。
5. `/community/review/` に管理トークンを入力して審査する。

Worker と静的サイトは別々にデプロイする。審査待ち・却下データの削除は Worker の Cron Trigger で毎日実行する。
## API と保存データ

- `POST /posts`: Turnstile 検証後、写真と投稿内容を審査待ちとして保存。
- `GET /posts`: 公開済み投稿のみ返す。
- `GET /photos/:id`: 公開済み写真のみ返す。
- `GET /admin/posts?status=pending` と `GET /admin/photos/:id`: 管理者認証付き審査キュー。
- `POST /admin/posts/:id` に `published` または `rejected` を指定して公開・却下。公開操作の再送は冪等に扱う。掲載済み投稿を `deleted` にすると写真と投稿レコードを削除する。
- D1 にはメールアドレスや投稿元IPを保存しない。写真は最大1MBのBLOBとして保存し、却下時に画像を削除する。審査待ち・却下投稿の本文は30日後に削除する。

外部公開前に Worker URL、Turnstile、D1 の設定を確認し、投稿・審査・公開・削除の各操作を実環境で確認する。
