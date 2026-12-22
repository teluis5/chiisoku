# SNSシェア画像

ニュース記事は記事別の1200 × 630 PNGを使います。専用画像が未登録の記事は、記事タイトル・カテゴリ・公開日からビルド時にシェア画像を生成します。自動生成されたニュースも対象です。画像はちいそくの色と文字で構成します。

- `public/og/news/<slug>.png` があれば、その画像を優先します。
- 自動生成の配信先は `/og/articles/<slug>.png` です。
- `npm run build` でPNGの寸法と、`og:image`・`twitter:image` がその記事の画像を参照していることを確認します。

概要入りの専用カードを手動生成する場合は、次のコマンドを使います。

```powershell
python scripts/generate_social_cards.py
```

特定の記事だけ更新する場合:

```powershell
python scripts/generate_social_cards.py --slug chiikawa-bakery-nagoya-2026
```

生成には Pillow と日本語フォントが必要です。Windows は Yu Gothic / Meiryo、Linux は Noto Sans CJK を自動で探します。別のフォントを使う場合は `CHIISOKU_JP_FONT` にファイルパスを指定します。
