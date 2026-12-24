# 多言語対応の翻訳管理

日本語を原文とし、韓国語（`ko`）、中国語の簡体字（`zh-Hans`）と繁体字（`zh-Hant`）、英語（`en`）の訳文を管理します。簡体字と繁体字は、対象地域や読者に合わせて別々に確認します。

- [`src/data/i18n.mjs`](../src/data/i18n.mjs) で対応言語と定型の表示文言を管理します。「整理券不要」「施設入場券が必要」「受付終了」「入場方法は未確認」はそれぞれ別の表示です。
- [`src/data/translation-catalog.mjs`](../src/data/translation-catalog.mjs) は、既存の店舗IDと整理券イベントIDに訳文を結び付けます。初期の対象は国内向け常設店ガイドの店名・場所・アクセスと、通知データに登録されている整理券イベントのタイトルです。日付・受付時刻・申込URL・在庫・個別の入場条件は、それぞれ既存の公開データから表示する設計です。
- 運用用SQLiteは共有ワークスペースの `5_script/data/chiisoku_translations/translations.sqlite3` に作成します。DBを同時に複数のPCから書き込まず、作業用のエクスポートと一緒に公開ディレクトリやGitの外で管理します。別の保存先を使う場合は `CHIISOKU_TRANSLATION_DB` に指定できます。

## 全ページの確認

Astroのビルドごとに、出力されたHTMLをページ単位で確認します。記事の追加・更新、店舗・在庫・整理券、一覧、検索対象外のページも含みます。商品履歴は別ファイルに分割する前に読み込みます。日本語ページのタイトル、説明、本文、代替テキストと、整理券・商品検索・商品紹介の公開JSONに含まれる表示文言を `.astro/translation-pages.json` に記録します。これはビルド環境内の作業ファイルです。公開用の `dist/` には含めません。

現状は日本語のみ公開し、未対応の組み合わせをビルドログに記録します。言語別ページを公開する場合は、各日本語ページに `/ko/`、`/zh-hans/`、`/zh-hant/`、`/en/` の対応ページが必要です。各ページの `html lang` と `<meta name="translation-source-revision" content="…">` を照合し、欠落、古い原文、対応先のないページがあればビルドを止めます。公開開始時にはビルド環境の `CHIISOKU_REQUIRE_TRANSLATIONS=1` を設定すると、言語別ページが全て消えた場合も検出できます。

公開用ページを生成する場合は、`export` の出力を `src/data/translations/<言語コード>.json` に配置します。ビルドでは全ての原文に対応する承認済み訳があることと、生成されたHTMLにその訳文が含まれることを確認します。訳文をそのまま表示するテキスト要素や属性が対象です。

手元のビルド後に `node $translationCli pages` を実行すると、各ページの原文の版と未承認の文言数を言語別に確認できます。たとえば `node $translationCli queue ko 'page./tickets/#'` は整理券ナビにある韓国語の確認待ち文言を取得します。新しいビルドで消えた文言は書き出し対象から外れます。JavaScriptで操作後に生成する文章と、訳の正確さは別途確認してください。

## 訳文を登録して確認する

プロジェクトルートから、サイトのビルドと同じ Node.js 24 で実行します。最初の例は、京都伏見店のアクセス案内を韓国語で管理する手順です。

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

翻訳DBと辞書は公開ページやサイトマップから参照していません。同じURL内の言語切り替えを使う場合は、各ページの文言の承認状況を確認してから接続します。
