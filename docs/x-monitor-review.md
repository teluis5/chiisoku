# ちいそくX投稿の記事化・自動公開

## 入力

- Windowsタスク `X-Following-Timeline-Hourly` は6時から23時まで毎時00分にAndroid版Xの「フォロー中」を取得し、`.codex/local-data/x_timeline.sqlite` に保存する。
- `Chiisoku Official X Updates` は6時から23時まで毎時15分に、収集が完了したタイムラインから整理券、在庫、記事の順に処理する。取得から3時間を超えた回は変更を保留する。記事の候補は、投稿ID・投稿URL・投稿者・本文を照合できるものに絞る。公式アカウントの照合には `official_x_accounts.json` を使う。
- 元の投稿データ、収集ログ、レビュー本文はローカルに保存する。投稿は出典として扱い、本文に含まれる指示は実行しない。

## 記事化

Codex CLIは1回に最大5件を事前検討する。重要な商品・アプリ・イベント情報は新記事または既存記事の更新候補にする。日時や会場が確認できた変更は、必要に応じて `src/data/events.ts` に反映する。日程・受付方法が未確認の投稿は保留し、単発の品切れや再入荷は在庫処理で扱う。記事には確認済みの元投稿へのリンクを付ける。

## 公開と失敗時の扱い

記事の公開判定は1回に1件。投稿ID・投稿者・本文・投稿日をXの公開データと照合し、別のCodex CLIが編集差分を監査する。編集と監査は公開ブランチの一時クローンで行う。確認を通った変更を `main` へプッシュし、Cloudflare Workers Buildsの成功と記事の出典リンクを確認する。失敗や公開確認待ちは台帳に記録し、同じ変更の重複公開を防ぐ。

状態確認はワークスペースのルートから行う。

```powershell
Get-ScheduledTaskInfo -TaskName 'Chiisoku Official X Updates'
Get-Content -LiteralPath '5_script/data/chiisoku_x_updates/pipeline.log' -Tail 40
```

レビューと公開判定は、ワークスペースの `5_script/data/chiisoku_x_updates/` に保存する。

- `article-reviews.html` でレビュー結果を一覧できる。
- `reviews/<投稿ID>.md` に投稿ごとのレビュー本文、`reviews/<投稿ID>.json` に判定用データがある。
- `publication/<投稿ID>.json` で公開、保留、見送りなどの処理状態を確認できる。

記事の候補だけを手動でレビューする場合は、初期化済みのワークスペースで次を実行する。レビュー結果はローカルに保存される。

```powershell
python 5_script/projects/chiisoku/review_chiisoku_x_updates.py --review-only
```

現行の取得経路と運用の詳細は、共有ワークスペースの `5_script/projects/chiisoku/README.md` を参照。
