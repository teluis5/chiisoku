"""Cache OSM venue coordinates for the events directory.

This is a manual, one-time geocoding helper. It uses one request at a time,
waits at least 1.1 seconds between requests, and keeps results in the repo so
the public site never calls the geocoder or sends a visitor's location.
"""

from __future__ import annotations

import json
import os
import re
import sys
import time
import unicodedata
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
EVENTS_FILE = ROOT / "src/data/events.ts"
COMMUNITY_FILE = ROOT / "src/data/community-events.ts"
SHOPS_FILE = ROOT / "src/data/shops.ts"
OUTPUT_FILE = ROOT / "src/data/venue-locations.json"
USER_AGENT = "chiisoku-event-guide/1.0 (+https://chiisoku.com/events/)"
MIN_REQUEST_INTERVAL_SECONDS = 1.1

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(errors="backslashreplace")

# Search terms for venues whose map listing uses a common alias, romanization,
# or city/address context. Keep broad neighborhood-only labels out of this map.
QUERY_OVERRIDES = {
    ("台湾", "臺中驛鐵道文化園區"): "臺中驛鐵道文化園區, 臺灣大道一段1號, 中區, 臺中市, Taiwan",
    ("韓国・京畿道", "エバーランド"): "Everland, 199 Everland-ro, Pogok-eup, Cheoin-gu, Yongin-si, Gyeonggi-do, South Korea",
    ("韓国・京畿道", "キャリビアンベイ"): "Caribbean Bay, 199 Everland-ro, Pogok-eup, Cheoin-gu, Yongin-si, Gyeonggi-do, South Korea",
    ("静岡県", "静岡PARCO"): "静岡PARCO, 静岡市葵区紺屋町6-7, 静岡県, Japan",
    ("東京都", "ZeroBase渋谷"): "ZeroBase Shibuya, 渋谷区道玄坂2-5-8, 東京都, Japan",
    ("福岡県", "福岡PARCO"): "福岡PARCO, 福岡市中央区天神2-11-1, 福岡県, Japan",
    ("愛知県", "名古屋PARCO"): "名古屋PARCO, 名古屋市中区栄3-29-1, 愛知県, Japan",
    ("千葉県", "豊砂公園（イオンモール幕張新都心前）"): "豊砂公園, 千葉市美浜区豊砂, 千葉県, Japan",
    ("熊本県", "アミュプラザくまもと"): "アミュプラザくまもと, 熊本市西区春日3-15-26, 熊本県, Japan",
    ("宮城県", "仙台PARCO1"): "仙台PARCO1, 仙台市青葉区中央1-2-3, 宮城県, Japan",
    ("北海道", "札幌アピア"): "札幌アピア, 札幌市中央区北5条西3丁目, 北海道, Japan",
    ("韓国・ソウル", "アイパークモール龍山店"): "아이파크몰 용산점, 서울특별시 용산구 한강대로23길 55, South Korea",
    ("広島県", "キデイランド広島パルコ店"): "広島PARCO本館, 広島市中区本通10-1, 広島県, Japan",
    ("東京都", "西武池袋本店"): "西武池袋本店, 豊島区南池袋1-28-1, 東京都, Japan",
    ("宮城県", "仙台PARCO"): "仙台PARCO, 仙台市青葉区中央1-2-3, 宮城県, Japan",
    ("埼玉県", "そごう大宮店"): "そごう大宮店, さいたま市大宮区桜木町1-6-2, 埼玉県, Japan",
    ("奈良県", "近鉄百貨店奈良店"): "近鉄百貨店奈良店, 奈良市西大寺東町2-4-1, 奈良県, Japan",
    ("埼玉県", "まるひろ川越店"): "丸広百貨店 川越, 埼玉県, Japan",
    ("京都府", "京都髙島屋S.C."): "京都高島屋, 京都市下京区真町52, 京都府, Japan",
    ("愛知県", "イオンモール東浦"): "イオンモール東浦, 知多郡東浦町緒川旭13-2, 愛知県, Japan",
    ("東京都", "キデイランド原宿店"): "KIDDY LAND Harajuku, 渋谷区神宮前6-1-9, 東京都, Japan",
    ("大阪府", "キデイランド大阪梅田店"): "KIDDY LAND Umeda, 大阪市北区芝田1-1-3, 大阪府, Japan",
    ("沖縄県", "サンエー浦添西海岸"): "サンエー浦添西海岸 PARCO CITY, 浦添市西洲3-1-1, 沖縄県, Japan",
    ("福岡県", "博多マルイ"): "博多マルイ, 福岡市博多区博多駅中央街9-1, 福岡県, Japan",
    ("東京都", "サンシャインシティアネックス"): "サンシャインシティ アネックス, 豊島区東池袋3-3-5, 東京都, Japan",
    ("東京都", "サンシャインシティ"): "ちいかわパーク, 豊島区東池袋3-3-5, 東京都, Japan",
    ("中国・上海", "上海黄浦区南京东路139号"): "上海黄浦区南京东路139号, 美伦大楼, 上海市, China",
    ("中国・杭州", "湖滨in77（杭州市上城区东坡路2号）"): "湖滨in77, 东坡路2号, 上城区, 杭州市, China",
    ("中国・広州", "天河城购物中心1层108铺（广州市天河区天河路208号）"): "天河城购物中心, 天河路208号, 天河区, 广州市, China",
    ("中国・深圳", "海岸城购物中心L2"): "海岸城购物中心, 文心五路33号, 南山区, 深圳市, China",
}

VENUE_ALIASES = {
    "エバーランド": ("Everland", "에버랜드"),
    "キャリビアンベイ": ("Caribbean Bay", "캐리비안 베이"),
    "湖滨in77（杭州市上城区东坡路2号）": ("湖滨银泰in77",),
    "天河城购物中心1层108铺（广州市天河区天河路208号）": ("天河城",),
    "海岸城购物中心L2": ("海岸城",),
    "上海黄浦区南京东路139号": ("美伦大楼",),
    "福岡PARCO": ("PARCO",),
    "福岡PARCO 2F": ("PARCO",),
    "仙台PARCO1 5F PARCO FACTORY SENDAI": ("Sendai PARCO",),
    "仙台PARCO": ("Sendai PARCO",),
    "仙台PARCO1": ("Sendai PARCO",),
    "名古屋PARCO 東館B1F PARCO BOX": ("PARCO",),
    "名古屋PARCO": ("PARCO",),
    "サンシャインシティアネックス": ("ちいかわパーク", "Chiikawa Park"),
    "サンシャインシティ": ("ちいかわパーク", "Chiikawa Park"),
    "博多マルイ": ("Marui",),
    "そごう大宮店": ("大宮そごう",),
    "近鉄百貨店奈良店": ("近鉄百貨店",),
    "京都髙島屋S.C.": ("Takashimaya",),
    "西武池袋本店": ("Seibu Ikebukuro Main Store",),
    "キデイランド大阪梅田店": ("KiddyLand Osaka Umeda",),
    "キデイランド広島パルコ店": ("Hiroshima PARCO Main Wing",),
    "静岡PARCO": ("PARCO",),
    "豊砂公園（イオンモール幕張新都心前）": ("豊砂公園", "Toyosuna Park"),
    "アイパークモール龍山店": ("아이파크몰 용산점",),
    "まるひろ川越店": ("丸広百貨店",),
}


def search_name(venue: str) -> str:
    return venue.split(" ", 1)[0].strip()


def normalized_name(value: str) -> str:
    value = unicodedata.normalize("NFKC", value).lower().replace("mio", "ミオ")
    return re.sub(r"[\s・,;，、]", "", value)


def is_generic_location_name(value: str) -> bool:
    if len(normalized_name(value)) < 3 or "エリア" in value or "など" in value:
        return True
    facility_markers = ("モール", "百貨店", "PARCO", "パルコ", "店", "センター", "ショッピング")
    return value.endswith("市") and not any(marker.casefold() in value.casefold() for marker in facility_markers)


def matching_alias(venue: str, result: dict) -> str | None:
    expected = search_name(venue)
    if is_generic_location_name(expected):
        return None
    display_name = result.get("displayName", "").split(",", 1)[0].split(";", 1)[0]
    candidates = (expected, *VENUE_ALIASES.get(expected, ()))
    return next((candidate for candidate in candidates if normalized_name(candidate) in normalized_name(display_name)), None)


def result_matches_venue(venue: str, result: dict) -> bool:
    return matching_alias(venue, result) is not None


def country_code(prefecture: str) -> str:
    if prefecture.startswith("台湾"):
        return "tw"
    if prefecture.startswith("韓国"):
        return "kr"
    if prefecture.startswith("中国"):
        return "cn"
    if prefecture.startswith("香港"):
        return "hk"
    return "jp"


def country_name(prefecture: str) -> str:
    if prefecture.startswith("台湾"):
        return "Taiwan"
    if prefecture.startswith("韓国"):
        return "South Korea"
    if prefecture.startswith("中国"):
        return "China"
    if prefecture.startswith("香港"):
        return "Hong Kong"
    return "Japan"


def records_from_events_source(source: str) -> list[tuple[str, str]]:
    records: list[tuple[str, str]] = []
    for line in source.splitlines():
        if "id:" not in line or "venueLabel:" not in line:
            continue
        prefecture = re.search(r"prefecture:\s*'([^']+)'", line)
        venue = re.search(r"venueLabel:\s*'([^']+)'", line)
        if prefecture and venue:
            records.append((prefecture.group(1), venue.group(1)))
    return records


def records_from_community_source(source: str) -> list[tuple[str, str]]:
    records: list[tuple[str, str]] = []
    blocks = re.split(r"^\s{2}},?\s*$", source, flags=re.MULTILINE)
    for block in blocks:
        if "officialUrl:" not in block:
            continue
        prefecture = re.search(r"prefecture:\s*'([^']+)'", block)
        venue = re.search(r"venueLabel:\s*'([^']+)'", block)
        if prefecture and venue:
            records.append((prefecture.group(1), venue.group(1)))
    return records


def records_from_shops_source(source: str) -> list[tuple[str, str]]:
    records: list[tuple[str, str]] = []
    for line in source.splitlines():
        if "brand:" not in line or "place:" not in line:
            continue
        prefecture = re.search(r"prefecture:\s*'([^']+)'", line)
        place = re.search(r"place:\s*'([^']+)'", line)
        if prefecture and place:
            records.append((prefecture.group(1), place.group(1)))
    return records


def load_output() -> dict:
    if not OUTPUT_FILE.exists():
        return {"attribution": "© OpenStreetMap contributors", "license": "ODbL-1.0", "locations": {}}
    return json.loads(OUTPUT_FILE.read_text(encoding="utf-8"))


def save_output(data: dict) -> None:
    temporary_file = OUTPUT_FILE.with_suffix(".json.tmp")
    temporary_file.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    os.replace(temporary_file, OUTPUT_FILE)


def geocode(query: str, code: str) -> dict | None:
    params = urlencode({"q": query, "format": "jsonv2", "limit": 1, "countrycodes": code})
    request = Request(
        f"https://nominatim.openstreetmap.org/search?{params}",
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
    )
    with urlopen(request, timeout=25) as response:
        matches = json.loads(response.read().decode("utf-8"))
    if not matches:
        return None
    match = matches[0]
    return {
        "latitude": float(match["lat"]),
        "longitude": float(match["lon"]),
        "osmType": match.get("osm_type"),
        "osmId": match.get("osm_id"),
        "displayName": match.get("display_name"),
        "query": query,
        "source": "OpenStreetMap Nominatim",
    }


def main() -> None:
    pairs = records_from_events_source(EVENTS_FILE.read_text(encoding="utf-8"))
    pairs += records_from_community_source(COMMUNITY_FILE.read_text(encoding="utf-8"))
    pairs += records_from_shops_source(SHOPS_FILE.read_text(encoding="utf-8"))
    data = load_output()
    locations: dict = data.setdefault("locations", {})
    unique = dict.fromkeys(f"{prefecture}|{venue}" for prefecture, venue in pairs)
    queries = {}
    for prefecture, venue in pairs:
        key = f"{prefecture}|{venue}"
        name = search_name(venue)
        queries[key] = QUERY_OVERRIDES.get(
            (prefecture, name),
            f"{name}, {prefecture}, {country_name(prefecture)}",
        )
    for key, location in locations.items():
        if location.get("unmatched") or not location.get("displayName"):
            continue
        venue = key.split("|", 1)[1]
        if not result_matches_venue(venue, location):
            location["unmatched"] = True
            location["rejectedDisplayName"] = location["displayName"]
            print(f"Rejected non-matching cached place name: {venue} -> {location['displayName']}")
    cached_queries = {
        location.get("query"): location
        for location in locations.values()
        if location.get("query") and not location.get("unmatched")
    }
    for key, query in queries.items():
        if key not in locations and query in cached_queries:
            locations[key] = cached_queries[query]
    requests_needed = [
        key for key in unique
        if key not in locations
        or locations[key].get("unmatched") and locations[key].get("query") != queries[key]
    ]
    previous_request_at = 0.0

    print(f"Total venue records: {len(pairs)}; unique labels: {len(unique)}; uncached: {len(requests_needed)}")
    for index, key in enumerate(requests_needed, start=1):
        prefecture, venue = key.split("|", 1)
        query = queries[key]
        wait = MIN_REQUEST_INTERVAL_SECONDS - (time.monotonic() - previous_request_at)
        if previous_request_at and wait > 0:
            time.sleep(wait)
        previous_request_at = time.monotonic()
        try:
            result = geocode(query, country_code(prefecture))
        except (HTTPError, URLError, TimeoutError) as error:
            result = None
            print(f"[{index}/{len(requests_needed)}] request failed: {venue}: {error}")
        matched_alias = matching_alias(venue, result) if result else None
        if result and matched_alias:
            result["matchedAlias"] = matched_alias
            locations[key] = result
            save_output(data)
            print(f"[{index}/{len(requests_needed)}] matched: {venue} -> {result['displayName']}")
        else:
            locations[key] = {
                "query": query,
                "source": "OpenStreetMap Nominatim",
                "unmatched": True,
                **({"rejectedDisplayName": result["displayName"]} if result else {}),
            }
            save_output(data)
            print(f"[{index}/{len(requests_needed)}] no verified match: {venue}")

    missing = [key for key in unique if locations.get(key, {}).get("unmatched")]
    print(f"Done. matched={len(unique) - len(missing)}, unmatched={len(missing)}; cached at {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
