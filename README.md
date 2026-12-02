# ちい速

ちいかわのニュースを紹介する非公式サイト。記事データは `src/data/news.ts` で管理し、お気に入りはブラウザの localStorage に保存する。

## 状況

初期実装。端末間同期やユーザー認証は未実装。

## 開発

Node.js 22.12 以上で `npm ci`、`npm run dev`。公開先は Cloudflare Workers + Static Assets。`main` へのプッシュを Cloudflare Workers Builds が検知し、Node.js 24 で `npm run build` の後、`npx cf deploy ./dist` でデプロイする。サイトの更新後は Cloudflare のビルド結果と公開ページを確認する。

将来の同期機能を導入する際は、認証方式、データ保存先と削除方法、プライバシー表記を決める。
