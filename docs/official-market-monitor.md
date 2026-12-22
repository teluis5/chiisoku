# ちいかわマーケット公式通販の監視

## 対象と動作

- 対象は `chiikawamarket.jp` の「再入荷商品」と「予約商品」コレクション。
- Windowsの専用Chromeプロファイルで公式商品一覧を確認し、販売中一覧・予約一覧への掲載状態と確認時刻を記録する。同期を有効にすると結果をD1に保存する。通知Workerの15分ごとの処理は、同期済みの変化を配信する。
- 初回走査は現状を基準値として保存し、既存商品の一斉通知はしない。
- 在庫あり一覧への出現・一覧からの消失、予約一覧での販売開始、予約商品ページの「受注生産」「受注販売」「受注受付中」表示を履歴化する。販売再開・予約受付・受注商品表示は専用通知に登録した購読者へ配信し、一覧からの消失は「在庫切れ」と断定せず履歴だけに記録する。監視開始後にコレクションへ加わった商品も記録対象にする。
- 直近90日間の変化と最後に正常確認できた時刻を `/official-market/` に表示する。商品リンクは公式ページを直接開く。

これはページ上で確認できる状態の定期観測です。カート投入や決済時の在庫確保は購入先で確認してください。観測と観測の間に起きた変化は取り逃す場合があります。一覧を正常に読み取れない場合は前回の状態を保持し、受注表示を確認できない商品は `unknown` とします。

## ローカルChromeでの監視

Windowsタスク `Chiisoku Official Market Monitor` はログオン中の9時と21時にCodex CLIを起動する。専用Chromeプロファイル、監視履歴、ログは `%LOCALAPPDATA%\Chiisoku\OfficialMarket\` に保存する。確認画面が表示されたときは本人が対応してから監視を再実行する。

サイトリポジトリのルートで、目的に合う行を1つ選んで実行する。`-Open` は専用Chromeを開く。引数なしでは監視プログラムを直接1回実行し、`-Codex` では定期タスクと同じCodex CLI経由で実行する。

```powershell
& '..\..\5_script\projects\chiisoku\run-official-market-monitor.ps1' -Open
& '..\..\5_script\projects\chiisoku\run-official-market-monitor.ps1'
& '..\..\5_script\projects\chiisoku\run-official-market-monitor.ps1' -Codex
```

定期タスクが未登録の環境では、次のコマンドで初回登録を行う。

```powershell
& '..\..\5_script\projects\chiisoku\register-official-market-monitor-task.ps1'
```

監視の実行ログは `%LOCALAPPDATA%\Chiisoku\OfficialMarket\logs\` の `monitor_*.log` にある。Codex CLI経由で監視を実行したときは、ツールの結果も同じ親フォルダ内の `cli-runs\` にJSONで保存される。

以後の定期実行を止めるには、登録済みのWindowsタスクを無効化する。

```powershell
Disable-ScheduledTask -TaskName 'Chiisoku Official Market Monitor' -TaskPath '\'
```

## 公式根拠

ちいかわマーケットの FAQ は、再販・受注生産の案内を公式Xで行うと説明し、商品ページの「入荷お知らせ」メールも案内しています。この仕組みは公式通販の商品一覧・商品ページ状態を検知します。商品ページの「受注生産ではありません」等の否定表現を除外して受注表示を判定します。公式Xの投稿本文から受付期間・再販予定を抽出する処理は含みません。告知のみで通販ページに反映されていない情報や説明欄に明示されない受注条件は記録されません。

「受注商品表示」は商品ページで確認した受注の記載に基づく記録です。過去の受付案内が残っている場合もあるため、現在の受付状況や対象期間は公式商品ページで確認します。

- https://chiikawamarket.jp/pages/faq
- https://chiikawamarket.jp/collections/restock
- https://chiikawamarket.jp/collections/preorder

## 運用反映

1. 同期が未設定の環境では、`chiisoku-push` D1 の既存スキーマを確認し、必要な `0002_official_market.sql` と `0003_official_market_order_status.sql` を番号順に適用する。適用済みの変更は既存の状態を使う。
2. 通知Workerの `/market-source` が `localSnapshotSync: 1` を返すことを確認する。Workerの更新が必要な場合は、既存のD1、VAPIDシークレット、Cronを維持する。
3. 認証済みWranglerを使える環境で初回同期を確認し、既存のタスクに同期を有効化する。

```powershell
& '..\..\5_script\projects\chiisoku\run-official-market-monitor.ps1' -Codex -Sync
& '..\..\5_script\projects\chiisoku\register-official-market-monitor-task.ps1' -Update -Sync
```

同期済みの状態は `/official-market/` と `https://notify.chiisoku.com/market-events` で確認する。未同期の履歴は同期確認まで保持し、次の実行で再試行する。初回の基準登録より前の履歴は通知対象から外し、確認から1時間以内の変化を配信対象とする。

通知APIは既存の `notify.chiisoku.com` カスタムドメインに接続した Worker を更新する。Worker のデプロイ後、カスタムドメイン・既存VAPIDシークレット・D1バインディング・両方のCronを維持できていることを確認する。既存の全般ニュース通知購読とは別テーブル・別操作で管理する。

### 通知の動作確認

初回同期後、検証用の端末で公式通販の通知を登録・解除できることを確認する。配信を確認する場合は検証用端末を登録し、次回以降の監視で実際に販売再開や予約受付を検出したときに、通知の商品名と確認時刻を画面の履歴と照合する。確認後は検証用端末の登録を解除する。

## 保存データ

- 商品のハンドル、商品名、公式URL、在庫・予約・受注状態、最終確認時刻。
- 変化の種別と時刻。90日を過ぎた履歴は定期処理で削除。
- 通知を希望した購読者のプッシュ送信先と暗号化キー、および重複配信防止用の購読識別子。停止時に該当購読を削除。
- 顧客の氏名、メールアドレス、注文情報は取得しない。
