# X投稿キャッシュ

各記事のX投稿表示は `XEmbed.astro` に統一し、`src/data/x-embed-config.ts` の `DEFAULT_X_EMBED_MODE`（またはビルド時環境変数 `X_EMBED_MODE`）で `official` / `cached` / `link` を一括切替する（既定値は `official`）。`cached` 選択時は `CachedXPost.astro` から `src/data/x-posts/<元ID>.json` を静的表示する。本文は省略せず、投稿者・公式Xロゴ・日時・Xで見るリンクを表示する。画像・動画はXのURLを直接参照する。記事表示とビルドから有料APIは呼ばない。登録時に作業用コピーとして公開リポジトリ外の `5_script/data/chiisoku_x_cache/media/<元ID>/` へ画像をローカル保存し、元投稿削除を検知した際は公開JSONと同時に削除する。

ワークスペースルートで実行：

```powershell
python 5_script/register_chiisoku_x_post.py --article chiikawa-sushi-chitose-2026
python 5_script/register_chiisoku_x_post.py --url https://x.com/user/status/123 --refresh
python 5_script/check_chiisoku_x_posts.py --force
python 5_script/check_chiisoku_x_posts.py --publish
& ./5_script/register_chiisoku_x_cache_task.ps1
```

登録は有料のX API v2を使う。既存のローカル認証ローダー（環境変数/.envのBearerまたは既存ユーザー認証）を使い、認証情報をサイト・JSON・ログに含めない。登録済みはスキップ。編集期限内は登録を拒否し、編集履歴に新IDがあれば最新版を取得する。登録後の編集はない前提で、更新が必要なら手動でrefreshする。

定期タスクは1時間ごとの期限判定とログオン時に実行し、投稿ごとの最後の確認成功から24時間経過したときのみ無料oEmbedを確認する。日次実行のわずかな時刻ずれで確認が翌々日に延びることを避ける。タスク設定とファイルロックで多重起動を防ぐ。PC停止中には確認できない。ローカル台帳 `5_script/data/chiisoku_x_cache/state.json` のcheckedAtが最新成功確認時刻で、公開JSONのcheckedAtは初回取得時刻。台帳と実行ログは公開しない。

404/403/410は閲覧不可としてキャッシュを削除する。これはoEmbedの判定に基づく運用で、削除・非公開の厳密な原因判別や規約適合の保証はしない。429/5xx/タイムアウト/不正な200応答は保持し、バックオフ後に再確認する。手動--forceで再確認可能。本文・メディアの編集、プロフィール変更の自動同期はしない。

--publishは対象JSONの削除のみコミットしmainへpushする。別のステージ済み変更やローカル/リモート履歴の差分があれば停止する。変更日時だけではコミットしない。公開記事から対象IDが消えたことを確認する（Cloudflare BuildsのAPI監視とは別）。失敗はタスク終了コードとchecks.logで確認し、次回再試行する。削除後もGit履歴には元データが残るため、履歴を含む削除依頼は別途対応が必要。

`XEmbed.astro` で `cached` 選択時にJSONが欠けた投稿は `official`（公式ウィジェット `XPost.astro`）へフォールバックする。`CachedXPost.astro` を直接呼んでJSONが欠けた場合は表示しない。
