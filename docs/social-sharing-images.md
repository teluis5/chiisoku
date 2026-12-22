# SNSシェア画像

共通レイアウトを使うページでは、ページ固有の指定がなければ `Layout.astro` の共通OGP画像を使います。ニュース記事は、記事タイトル・カテゴリ・概要・公開日を使った記事別PNGを割り当てます。画像には公式キャラクター画像を使わず、ちいそくの色と文字で構成しています。

- 画像: `public/og/news/<slug>.png`（1200 × 630 PNG）
- 設定: `src/pages/news/[slug].astro` が画像の有無を確認し、未生成なら `/og/default.png` を指定
- OGP/Xタグ: `src/layouts/Layout.astro` が絶対URL、形式、寸法、代替テキストを出力

`src/data/news.ts` に記事を追加・変更した後、画像を更新する場合:

```powershell
python scripts/generate_social_cards.py
```

特定の記事だけ更新する場合:

```powershell
python scripts/generate_social_cards.py --slug chiikawa-bakery-nagoya-2026
```

生成には Pillow と日本語フォントが必要です。Windows は Yu Gothic / Meiryo、Linux は Noto Sans CJK を自動で探します。別のフォントを使う場合は `CHIISOKU_JP_FONT` にファイルパスを指定します。
