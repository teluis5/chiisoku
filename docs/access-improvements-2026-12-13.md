# アクセス分析に基づく改善（2026年12月13日）

## 計測

`chiisoku_navigation` を dataLayer に送る。`navigation_type` は `/popup/` から記事への `popup_to_article` と、記事から `/tickets/` への `article_to_ticket`。`source_path` と `destination_path` はパスのみ。管理者モードでは送信しない。

GA4 に表示するには Google タグマネージャー側でカスタムイベント `chiisoku_navigation` をトリガーにし、同名の GA4 イベントタグと各パラメータを設定する必要がある。GTM の変更と公開が確認できるまで、GA4 に値が入っていると判断しない。

## 整理券と自動更新

整理券の新しい受付時刻はイベント情報と記事に記載した。通知 Worker は別デプロイのため、新規のプッシュ通知スケジュールは追加していない。Worker の登録と配信設定を確認したうえで通知を増やす。

自動更新スクリプトはワークスペースの `5_script/projects/chiisoku/publish_chiisoku_x_updates.py` にある。サイトの Git リポジトリ外で管理されるため、サイトのコミットには含まれない。手元の作業と変更対象が重なる場合は公開保留とし、公開先が生成中に動いた場合も保留する。運用ログと次回の実行結果を確認する。
