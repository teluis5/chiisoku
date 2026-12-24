# 多言語対応の翻訳管理

日本語を原文とし、韓国語（`ko`）、中国語の簡体字（`zh-Hans`）と繁体字（`zh-Hant`）、英語（`en`）の訳文を管理します。簡体字と繁体字は、対象地域や読者に合わせて別々に確認します。

- [`src/data/i18n.mjs`](../src/data/i18n.mjs) で対応言語と定型の表示文言を管理します。「整理券不要」「施設入場券が必要」「受付終了」「入場方法は未確認」はそれぞれ別の表示です。
- [`src/data/translation-catalog.mjs`](../src/data/translation-catalog.mjs) は、既存の店舗IDと整理券イベントIDに訳文を結び付けます。初期の対象は国内向け常設店ガイドの店名・場所・アクセスと、通知データに登録されている整理券イベントのタイトルです。日付・受付時刻・申込URL・在庫・個別の入場条件は、それぞれ既存の公開データから表示する設計です。
- 運用用SQLiteは共有ワークスペースの `5_script/data/chiisoku_translations/translations.sqlite3` に作成します。DBを同時に複数のPCから書き込まず、作業用のエクスポートと一緒に公開ディレクトリやGitの外で管理します。別の保存先を使う場合は `CHIISOKU_TRANSLATION_DB` に指定できます。

## 自動更新

Windows の `Chiisoku Translation Sync` は30分ごとに GitHub の `main` を取得し、同じコミットの日本語データから非公開の `translations.sqlite3.current.json` を作成します。運用スクリプトは `5_script/projects/chiisoku/run_translation_sync.py`、登録は同じ場所の `register_translation_sync_task.ps1` です。実行結果はDBの隣の `sync.log` で確認できます。

- 記事のタイトル・要約・本文、追記、イベント名・入場案内、店舗別の商品名を翻訳対象に追加します。MDXを使用する記事は、タイトルと要約を対象とし、MDXの変更時にも再確認します。
- 整理券の対象日・受付時刻・LINE申込先・在庫報告は既存のデータから取得します。入場区分や在庫報告の種類は共通のコードで持ち、表示ラベルだけを各言語に切り替えます。
- 初回は現在の原文を記録します。次回以降、追加・変更された原文だけを1回最大6件、既存のCodex CLIで4言語の下訳にします。下訳が失敗した場合は次回に再試行します。承認済みの訳文や手動の下訳は自動処理で上書きしません。
- 更新ファイルには原文・確認待ちのキー・承認済みの訳文・各言語の共通ラベルと日程等を保存します。下訳の本文はSQLiteで管理します。手動で承認した内容は次回の同期で更新ファイルに反映されます。公開ページに接続する際は、原文のリビジョンを確認して承認済みの訳文だけを使います。

## 訳文を登録して確認する

プロジェクトルートから、サイトのビルドと同じ Node.js 24 で実行します。初回の同期後は、直近の同期で取得した `main` の原文を参照します。次の例は、京都伏見店のアクセス案内を韓国語で管理する手順です。

```powershell
$translationCli = '../../5_script/projects/chiisoku/translation_catalog.mjs'
$draftFile = Join-Path $env:TEMP 'chiisoku-fushimi-ko.json'
node $translationCli status
node $translationCli queue ko shop.mogumogu-fushimi.access | Set-Content -LiteralPath $draftFile -Encoding utf8
```

1. キューにある `source` を読み、各行の `translation` に文章を入力します。翻訳する行だけを残し、`locale`、`key`、`revision` を保持します。人手の翻訳や機械翻訳の下訳を取り込めます。
2. `node $translationCli draft ko $draftFile` で下訳を保存します。`queue` で下訳を取得し直せます。承認済みの訳文を直すときは、例のように `queue` に対象のキーを全て指定すると、原文と承認済み訳文も取得できます。
3. 店名・駅名・入場条件などを原文と照合し、確認したファイルを `node $translationCli approve ko $draftFile` で承認します。DB内の訳文と一致する内容だけ承認できます。保存済みの訳文を編集したときは下訳に戻ります。
4. `node $translationCli export ko` で、その時点の原文に一致する承認済み訳文だけをJSONで書き出します。同じ手順をほかの言語コードにも使えます。

原文やアクセス案内の参照先が変わると、以前の訳文はDBに残り、作業一覧で `stale` になります。該当する行の訳文を入力し直してから承認します。削除された原文の訳文は書き出しの対象から外れます。将来ページから読み込むときは、書き出しを原文の更新に合わせて作り直すか、JSON内の `revision` を現在の原文と照合してください。訳文はプレーンテキストとして表示し、申込リンクや時刻は元のデータを使用します。

翻訳DBと辞書は公開ページやサイトマップから参照していません。同じURL内の韓国語案内や言語別ページは、公開範囲を決めてから接続します。
