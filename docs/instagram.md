# Instagram投稿の埋め込み

記事のMDXから、公開投稿またはリールのURLを指定します。URLはInstagramの投稿画面から取得し、記事の内容と関連する投稿を選びます。

```mdx
import InstagramEmbed from '../../../components/InstagramEmbed.astro';

<InstagramEmbed url="https://www.instagram.com/p/投稿ID/" title="投稿内容を簡潔に説明" />
```

`url` は `https://www.instagram.com/p/投稿ID/` または `https://www.instagram.com/reel/投稿ID/` の形式を使用します。URLのクエリは埋め込みに引き継ぎません。公開状態や投稿者の埋め込み設定、閲覧環境により表示できない場合は、下の「Instagramで投稿を見る」リンクから確認できます。

新規記事では本文を `src/content/blog/<slug>/index.mdx` に置き、`src/data/news.ts` に同じslugの情報を登録します。実際の投稿URLと表示を確認してから公開してください。
