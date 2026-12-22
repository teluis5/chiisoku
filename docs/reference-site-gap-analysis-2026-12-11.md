# 参考サイト比較メモ（2026-12-11）

## ちいそく側で確認できた既存機能

- 発売・イベントの月間カレンダーとタイムライン、発売／イベントの切り替え
- ニュース記事のお気に入り保存、整理券・新着情報のプッシュ通知
- グッズ一覧、推しキャラ検索、カテゴリー一覧
- 常設店・カフェの地域／ブランド別ガイド
- 会場別記事、整理券専用ページ、記事内の公式出典・更新履歴

## 参考サイトにあり、ちいそくで強化余地があるもの

1. **おでかけ先を横断する地域別一覧**

   ちいふぁんは POP UP、常設店、パーク、飲食店などを地域・施設種別で探せて、開催中／これから、会期、整理券の有無を一覧化。近い順の表示もある。ちいそくには常設店の地域別ガイドやイベントの都道府県データはあるが、イベント横断の地域絞り込み・地図表示は弱い。
2. **イベントの「行きたい」と個人予定一覧**

   ちいふぁんにはイベントを保存して My予定 から確認する導線がある。ちいそくのお気に入りはニュース記事単位で、整理券通知はあるが、訪問予定をまとめる機能とは異なる。
3. **地域の小規模催事を含む月別まとめ**

   chiikawapark.com は POP UP 以外に、撮影会・かくれんぼ・ワークショップなどを月ごとにまとめて更新。ちいそくの予定データは発売日と主要イベントが中心で、この種の催事を横断する月次まとめには拡張余地がある。
4. **検索・タグ・人気記事からの回遊**

   chiikawapark.com には記事検索、タグ／カテゴリー一覧、人気記事欄がある。ちいそくにはカテゴリー一覧がある一方、共通ナビから使うサイト全体検索、タグ一覧、人気記事ランキングは現行レイアウトで確認できなかった。
5. **ちいかわパークの専用来場ガイド**

   公式サイトは当日券状況、営業時間、チケット購入、FAQを案内。ちいそくの常設店ガイドではパークは一覧の一施設なので、公式情報への導線を維持した来場ガイド（アクセス、所要時間、入場の流れ等）に広げる余地がある。

## 優先候補

1. 会場・常設店を地域／種別／開催状況で探せる一覧
2. イベント単位の「行きたい」保存と訪問予定一覧
3. 地域イベントの月別まとめ
4. サイト全体検索・タグ・人気記事

## 実装状況（2026-12-12）

- **対応済み（作業ツリー）**: `/events/` をおでかけ先の入口にし、イベント会場の地域・開催月・キーワード・参加方法・終了状況の絞り込みと地図検索、常設店・カフェの既存地域／ブランド別ガイドを同じページにまとめた。複数月にまたがる会期は各開催月で検索できる。
- **対応済み（作業ツリー）**: イベント単位の「行きたい」保存と `/favorites/#plans` の予定一覧を追加。記事ページからも保存可能。保存はブラウザ単位。
- **対応済み（作業ツリー）**: `/search/` に公開記事・イベント会場・グッズの検索と、記事のカテゴリー／キャラクターから作るタグ導線を追加し、共通ナビからアクセス可能にした。
- **対応済み（作業ツリー）**: `/tags/` にカテゴリとキャラクターのタグ一覧を記事件数つきで追加し、共通ナビと検索ページからアクセスできるようにした。
- **対応済み（作業ツリー）**: `/chiikawa-park/` にチケット・料金・来場前の注意・所在地のガイドを追加し、常設店ガイドからリンク。変動する営業時間や当日券は公式確認へ誘導。
- **対応済み（作業ツリー）**: ちいかわパーク来場ガイドに次回チケット発売日と対象月を追加。公式の「毎月15日12時、2か月先の分を販売（土日祝は直前営業日に繰上げ）」というルールからビルド時に算出し、発売前の再確認先も示す。
- **月別まとめを実装**: `/events/monthly/` と `/events/monthly/YYYY-MM/` を追加し、`community-events.ts` の1開催1レコードから月別ページを自動生成する。複数月にまたがる開催は各月に含め、参加方法・「行きたい」ボタン・公式案内も共通コンポーネントで表示する。全国の開催情報を網羅するには各施設の告知を継続確認する必要がある。
- **地域イベントの一覧対応**: 撮影会・ワークショップ等をホームの「もうすぐの予定」、`/events/` の地域・月別検索、予定保存、サイト内検索、`/calendar/` の月間カレンダー／タイムラインにも掲載。イベントは `community-events.ts` に1開催単位で登録し、`event-catalog.ts` が各画面用データを集約する。2026年12月開催分14件と2027年1月開催分3件を公式告知で確認。2026年12月26日～2027年1月13日のちいかわパーク期間限定グリーティングも登録済み。
- **対応済み（作業ツリー）**: ちいふぁんで紹介されていた東京駅一番街のスタンプラリーと、ちいかわパーク側の月次まとめで目立つクリスマスマーケットを、カレンダーと地域別会場一覧に追加した。参加費・整理券／チケットの案内は共通のイベントデータに置き、専用ページから公式案内へ移動できる。
- **対応済み（作業ツリー）**: ちいふぁんの開催予定にも載る韓国のエバーランド「Holiday Wish」とキャリビアンベイ「Winter Spa Cabi」を共通の地域イベントデータへ追加。海外地域のイベント一覧、カレンダー、行きたい予定、公式案内への導線から利用できる。施設入場券が必要な催事を整理券対象期間と誤表示しないよう、入場券ステータスを分けた。
- **対応済み（作業ツリー）**: ちいかわクリニック8会場の場所と開催期間を `events.ts` に統合し、特集ページの開催一覧も同じレコードを参照するようにした。これで会場ごとに地域検索、カレンダー、行きたい予定保存、公式案内への個別導線が使える。
- **対応済み（作業ツリー）**: キデイランド公式の開催案内にある、対象ちいかわらんど11店舗も永続店舗IDで共通データ化。ちいかわクリニック特集に対象店一覧を追加し、常設店ガイドと横断おでかけ一覧の各店舗カードからも販売開始情報に移動できる。公式告知に終了日はないため推測せず、在庫状況も断定しない。
- **対応済み（作業ツリー）**: 参考サイトの海外常設店情報と照合し、ソウル龍山店と香港MOKO店を常設店の共通データへ追加。国内外を同じ検索・地域フィルターで探せて、海外地域では国・都市を含めた地図検索と運営元／公式施設へのリンクを表示する。現地営業時間も現地時間と明記し、訪問前の公式確認を促す。
- **対応済み（作業ツリー）**: 0% TAIPEIの公式案内で確認できる台北常設店と、運営会社が発表した台北のちいかわ大判焼き常設店も同じ店舗データに追加。台湾・台北として海外フィルターに含め、所在地、現地営業時間、運営元の案内へつないだ。
- **対応済み（作業ツリー）**: 中国本土の開店済み旗艦店5店（上海・杭州・南京・広州・深圳）を、海外常設店の共通マスターへ追加。住所と開店日を登録し、確認できた店舗のみ現地営業時間を掲載。店舗カードから中国公式微博へ遷移でき、国・都市名で検索できる。2026年12月以降の未開店店舗は含めていない。
- **対応済み（作業ツリー）**: 9090×ちいかわ POPUP TOURの渋谷・心斎橋・福岡・名古屋4会場を共通イベントデータに追加。記事、会場別申込案内、地域／月別一覧、カレンダーが同じ日程・営業時間を参照する。LINEの事前申込、受付期間、本人確認の注意を掲載し、申込リンク先は会場別案内を経由させた。
- **対応済み（作業ツリー）**: セブン‐イレブン×ちいかわの全国LINEスタンプラリーを `events.ts` の共通カレンダーへ追加。開催期間、実施時間、店舗巡回が必要なこと、スタンプ数ごとの特典、引換期限を登録し、カレンダー・地域別おでかけ一覧・行きたい保存・検索で利用できる。
- **対応済み（作業ツリー）**: ちいかわベーカリー NAGOYA POP UP SHOPを開催期間・営業時間・休業日・日ごとに変わる入場整理券の案内とともに共通イベントデータへ追加。公式が日程ごとに案内する条件のため、未確定の受付日は推測せず公式告知へ誘導する。
- **対応済み（作業ツリー）**: 人気記事はGA4のちいそく専用プロパティから、`chiisoku.com` の直近30日（当日を除く）の `screenPageViews` 順に生成する。トップページと記事ページに共通コンポーネントで表示し、更新日と集計期間も明示する。`python scripts/update-popular-articles.py` でJSONを更新する。サービスアカウントキーはワークスペース外に置き、リポジトリやビルド環境へ追加しない。
- **データ品質を補強**: 小規模イベントの共通データで、安定ID、日付、必須会場情報、HTTPSの公式出典URLをビルド時に検証する。参加費区分と金額・条件、当日整理券の配布案内の不整合も静的生成前に検出する。
- これらはローカルの未コミット変更であり、GitHub公開・デプロイはしていない。作業ツリーに既存の未コミット変更があるため、公開状態との一致も未確認。
- **対応済み（作業ツリー）**: `/events/` にイベント65件と常設店38件を同じ一覧に出す `OdekakeDirectory.astro` を追加。キーワード・種類・地域・開催月・参加方法を共通で絞り込める。距離順もイベント／常設店を横断し、位置情報は利用者の操作後にブラウザから取得して端末内で計算する。OSMタイルの地図表示は絞り込みと連動し、同じ場所の会場は複数情報をまとめて表示する。
- **対応済み（作業ツリー）**: ちいふぁんの「My予定」に合わせ、イベントだけでなく `/events/` と `/shops/` の常設店・カフェも「行きたい」に保存できるようにした。`plannedOutings` がイベント・店舗の共通予定データを組み立て、保存リストから元の店舗カードを検索できる。
- **対応済み**: `/planner/` の「ちい活おでかけ計画」では、日付・地域で候補を絞り、イベントと常設店を一日の訪問予定にまとめられる。訪問順、整理券の確認、持ち物、メモをブラウザ内に保存し、印刷やPDF保存に対応する。位置情報がある店舗には会場からの直線距離を表示する。`/events/` と保存リストから計画へ移動できる。
- **一部対応**: 2026-12-12時点で重複ラベルをまとめた81地点のうち62地点を照合済み。未照合は19地点。内訳はイベント会場47地点中40、常設店35地点中23（両方に含まれるラベルあり）。ちいかわパークはOSMの施設地点をイベント会場・常設店から共通参照し、店舗データにもサンシャインシティ アネックス B1F・1Fを登録した。西武池袋本店、キデイランド大阪梅田店、イオンモール佐野新都市、広島PARCO本館、静岡PARCO、豊砂公園、香港MOKO、池袋PARCO、サンエー浦添西海岸PARCO CITY、ソウル龍山アイパークモール、丸広百貨店川越店のOSM施設地点も追加し、催事・常設店の各カードで共有する。名古屋PARCOは東館3Fのちいかわらんど、東館B1Fのまじかるちいかわ、西館8Fの催事に場所を分け、東館・西館のOSM地点へそれぞれ結び付けた。地名末尾の「市」を一律除外していた判定も修正し、名称に施設語がある場合は照合を継続する。照合できない場所は一覧に残して距離計算対象から除外する。Nominatim検索は会場の国に応じて日本・台湾・韓国・中国・香港を切り替える。韓国の季節催事2会場は現地語名で照合済み。中国の上海・杭州・広州・深圳はOpenStreetMap上の施設名と住所を照合して座標を追加。南京店は施設住所を確認できたが、対応するOpenStreetMap施設地点を一意に照合できず、近い順表示の対象外としている。
- **継続候補**: 未照合のイベント会場・常設店座標の補完と、全国の小規模イベント情報の継続確認。

## 参考URL

- ちいふぁん おでかけ一覧: https://chiifan.com/odekake
- ちいふぁん POP UP一覧: https://chiifan.com/popup
- ちいふぁん カレンダー: https://chiifan.com/calendar
- chiikawapark.com 月次イベント記事: https://chiikawapark.com/events/20467/
- chiikawapark.com タグ／カテゴリー例: https://chiikawapark.com/tag/chiikawapark/
- ちいかわパーク公式: https://chiikawapark-tokyo.jp/
- ちいかわパーク公式チケット情報: https://chiikawapark-tokyo.jp/ticket
- Mapcarta／OpenStreetMap「Chiikawa Park」: https://mapcarta.com/N13321786436
- Mapcarta／OpenStreetMap「Seibu Ikebukuro Main Store」: https://mapcarta.com/W715271280
- Mapcarta／OpenStreetMap「KiddyLand Osaka Umeda」: https://mapcarta.com/N4750296921
- Mapcarta／OpenStreetMap「イオンモール佐野新都市」: https://mapcarta.com/W450034024
- Mapcarta／OpenStreetMap「Hiroshima PARCO Main Wing」: https://mapcarta.com/W93556244
- Mapcarta／OpenStreetMap「静岡PARCO」: https://mapcarta.com/W128635185
- Mapcarta／OpenStreetMap「Toyosuna Park」: https://mapcarta.com/W255233556
- Mapcarta／OpenStreetMap「MOKO」: https://mapcarta.com/W37517528
- 名古屋PARCO「ちいかわらんど」公式店舗案内: https://nagoya.parco.jp/shop/detail/?cd=028146
- 名古屋PARCO「まじかるちいかわストア」公式店舗案内: https://nagoya.parco.jp/shop/detail/?cd=029195
- 名古屋PARCO西館 OpenStreetMap: https://mapcarta.com/W200265098
- 名古屋PARCO東館 OpenStreetMap: https://mapcarta.com/W200265107
- 池袋PARCO OpenStreetMap: https://www.openstreetmap.org/relation/4853210
- サンエー浦添西海岸PARCO CITY（施設概要）: https://www.parco.co.jp/pdf/jp/cname_20190415145851.pdf
- サンエー浦添西海岸PARCO CITY OpenStreetMap: https://www.openstreetmap.org/relation/21111224
- アイパークモール龍山店 OpenStreetMap: https://www.openstreetmap.org/node/13947202884
- 丸広百貨店 川越店（公式）: https://maruhiro-ds.jp/kawagoe/index.html
- 丸広百貨店川越店 OpenStreetMap: https://www.openstreetmap.org/way/219977475
- ちいかわぽけっと POP UP STORE 第5弾（公式）: https://chiikawa-info.jp/p26/chiikawa_pocket052612/
- Hangsi ちいかわチケットカレンダー（次回発売日の表示例）: https://hangsi.kr/chiikawa/en/complete
- 内閣府「国民の祝日について」: https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html
- セブン‐イレブン「冬もちいかわとワクワクしよっ！」公式キャンペーン: https://www.sej.co.jp/cmp/ck2612/
- ちいかわ中国公式微博（旗艦店告知）: https://weibo.com/7963282024
- 上海旗艦店 所在地・営業時間の公式告知: https://weibo.com/7963282024/Q50dMf72A
- 阿里魚（運営元）の店舗網に関する2026年中間報告: https://www1.hkexnews.hk/listedco/listconews/sehk/2026/1118/2026111800858.pdf
- 上海・杭州の公式旗艦店に関する阿里魚の報告: https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0527/2026052701487_c.pdf
- 南京旗艦店の開店日・施設（北京日報）: https://news.bjd.com.cn/2026/07/28/11889824.shtml
- 広州・深圳旗艦店の開店日（北京日報）: https://news.bjd.com.cn/2026/09/25/11973778.shtml
- 広州・深圳の住所・開店日（阿里魚公式微博投稿のミラー）: https://www.sina.cn/news/detail/5342384566569244.html
- 杭州 湖滨银泰in77 A区（OpenStreetMap由来）: https://mapcarta.com/W109882469
- 広州 天河城百货（OpenStreetMap由来）: https://mapcarta.com/W941034468
- 深圳 海岸城西座（OpenStreetMap由来）: https://mapcarta.com/W235151190
- 上海 美伦大楼（OpenStreetMap由来）: https://mapcarta.com/W1156620261
- 福岡PARCO: https://mapcarta.com/W792115913
- 仙台PARCO: https://mapcarta.com/N9312355619
- 名古屋PARCO東館: https://mapcarta.com/W200265107
- 博多マルイ: https://mapcarta.com/N3751230828
- そごう大宮店: https://mapcarta.com/W27237609
- 近鉄百貨店（奈良ファミリー）: https://mapcarta.com/N8554115882
- 京都髙島屋: https://mapcarta.com/W344481002
- エバーランド × ちいかわ「Holiday Wish」公式: https://web.everland.com/pick/2026/holiday-wish/index.html
- キャリビアンベイ × ちいかわ「Winter Spa Cabi」公式: https://web.everland.com/pick/2026/winter-spa-cabi/index.html
- 2催事の開催期間・企画概要（Samsung C&T公式）: https://news.samsungcnt.com/en/features/resort/2026-12-winter-days-at-everland-and-spa-days-at-caribbean-bay-with-chiikawa-and-friends/
- イオンモール久御山「ちいかわ むちゃフォトパーティ!!」: https://www.aeon.jp/sc/kumiyama/event/event_e96653_as.html
- イオンモール茨木「ちいかわとかくれんぼ！」: https://www.aeon.jp/sc/ibaraki/event/event_e95633_as.html
- イオン藤井寺SC「ちいかわ わーくしょっぷのじかん」: https://fujiidera-sc.aeonmall.jp/event/229c4489-6ca6-447d-ba64-0721d2df1888
- 須磨パティオ「ちいかわ わーくしょっぷのじかん」: https://www.patio.gr.jp/event/christmas-workshop/
- イオンモール神戸北「ちいかわ むちゃフォトパーティ!!」: https://kobekita.aeonmall.jp/event/8cc86691-efd0-47b2-b709-93bdb95473e6
- イオンモール多摩平の森「ちいかわ むちゃフォトパーティ!!」: https://tamadairanomori.aeonmall.jp/event/541c7bde-2b03-48d7-b984-c4ff7e492154
- イオンモール木更津「ちいかわ＆ハチワレ＆うさぎ 写真撮影会」: https://kisarazu.aeonmall.jp/event/625a51fb-3fb4-4eaf-9f83-2fd64693839f
- イオンモール東浦「ちいかわ わーくしょっぷのじかん」: https://higashiura.aeonmall.jp/event/1cfcc6c3-e399-4ef0-942d-459e59d36bcf
- イオンモール佐野新都市「ちいかわ＆ハチワレ＆うさぎ写真撮影会」: https://aeon.jp/sc/sanoshintoshi/event/event_e95396_as.html
- イオンモール下田「ちいかわ＆ハチワレ＆うさぎ写真撮影会」: https://shimoda.aeonmall.jp/event/49c2d09b-4fc7-4895-ba47-5dc79dcaf023
- イオンモール大牟田「ちいかわむちゃフォトパーティ!!」: https://omuta.aeonmall.jp/event/6abbcbb4-f787-45ce-8933-acb460a398eb
- イオンモール鶴見緑地「ちいかわ むちゃフォトパーティ!!」: https://tsurumiryokuchi.aeonmall.jp/event/5d6a3295-4bac-4f1b-b604-39eacb4eb1b1
- イオンモール大和郡山「ちいかわ むちゃフォトパーティ！！」: https://yamatokoriyama.aeonmall.jp/event/86239361-a025-400f-b94a-3a7cca3bc8f2
- イオンモール浜松志都呂「ちいかわとかくれんぼ！」: https://hamamatsushitoro.aeonmall.jp/event/dcd77ac0-0c6d-4b3f-99b4-ac4732fe3645
- ちいかわグッズ公式「ちいかわ わーくしょっぷのじかん」開催告知（グリーンシティ）: https://x.com/chiikawa_kouhou/status/2130165725885272252
- 東京駅一番街「ちいかわスタンプラリー」: https://www.tokyoeki-1bangai.co.jp/event/detail/?cd=001281
- ちいかわクリスマスマーケット（公式）: https://contents-abema.com/chiikawa-christmas-market/
- グランスタ東京「ちいかわ×東京ばな奈」: https://www.gransta.jp/news/info/bananna/
- エキュート大宮「ちいかわ×東京ばな奈」: https://www.ecute.jp/omiya/limitedshop/7354
- JR上野駅「ちいかわ×東京ばな奈」: https://prtimes.jp/main/html/rd/p/000002212.000025606.html
- 静岡PARCO「ちいかわレストラン 討伐フェア」: https://cafe.parco.jp/event/menu/chiikawarestaurant_drinkT_shizuoka?area=031750
- 9090×ちいかわ POPUP TOUR: https://yz-store.com/en/pages/9090-chiikawa
- ちいかわベーカリー NAGOYA POP UP SHOP: https://chiikawabakery.jp/information-popup_nagoya/
- ちいかわベーカリー NAGOYA POP UP SHOP 開催告知: https://chiikawabakery.jp/topics/20261124/

## 注記

- `chiikawapark.com` は施設公式ではなく、ちいかわニュースを扱うファンメディア。施設公式サイトは `chiikawapark-tokyo.jp`。
- ちいそくの公開ページは調査ツールで取得できなかったため、ちいそく側は2026-12-11時点の作業ツリーのソースを読んで比較した。作業ツリーには未コミット変更があったため、公開状態との一致は未確認。
