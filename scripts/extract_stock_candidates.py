"""Extract private review candidates from the local X timeline SQLite database.

This script never writes public site data. Review the output, confirm each source,
and promote only verified, normalized reports to src/data/stock-reports.json.
"""

from __future__ import annotations

import argparse
import json
import re
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DB = ROOT / ".codex" / "local-data" / "x_timeline.sqlite"
DEFAULT_OUTPUT = ROOT / ".codex" / "local-data" / "stock-review-candidates.json"

STOCK_TERMS = {
    "restock": ("再入荷", "入荷予定", "入荷いたします", "再販"),
    "sold_out": ("品切れ", "お品切れ", "欠品", "完売", "売り切れ", "売切れ"),
}
PRODUCT_LINE = re.compile(r"^\s*[・●•▪*-]\s*(.+?)\s*$", re.MULTILINE)
STATUS_URL = re.compile(r"^https?://(?:www\.)?x\.com/([^/]+)/status/(\d+)(?:\?.*)?$")
KNOWN_STORES = {
    "小樽店": "ちいかわもぐもぐ本舗 小樽店",
    "京都伏見店": "ちいかわもぐもぐ本舗 京都伏見店",
    "川越店": "ちいかわもぐもぐ本舗 川越店",
}


def snowflake_time(post_id: str) -> str | None:
    if not post_id.isdigit():
        return None
    milliseconds = (int(post_id) >> 22) + 1_288_834_974_657
    japan = timezone(timedelta(hours=9))
    return datetime.fromtimestamp(milliseconds / 1000, timezone.utc).astimezone(japan).isoformat(timespec="seconds")


def read_latest_complete_session(db_path: Path) -> tuple[dict, list[dict]]:
    uri = db_path.resolve().as_uri() + "?mode=ro"
    with sqlite3.connect(uri, uri=True) as connection:
        connection.row_factory = sqlite3.Row
        session = connection.execute(
            """SELECT * FROM collection_sessions
               WHERE COALESCE(stop_marker, '') = ''
                 AND ads_excluded = 1 AND program_only = 1 AND retweets_excluded = 1
                 AND following_verified_at IS NOT NULL
               ORDER BY captured_at DESC LIMIT 1"""
        ).fetchone()
        if not session:
            raise RuntimeError("No complete, filtered, following-verified collection session was found.")
        rows = connection.execute(
            """SELECT DISTINCT t.* FROM collection_session_items si
               JOIN timeline_items t ON t.item_key = si.item_key
               WHERE si.session_id = ? AND t.item_kind = 'post' AND t.body_complete = 1
                 AND COALESCE(t.is_ad, 0) = 0 AND COALESCE(t.is_repost, 0) = 0
                 AND t.post_id IS NOT NULL AND t.post_url IS NOT NULL
               ORDER BY t.posted_time_label""",
            (session["id"],),
        ).fetchall()
    return dict(session), [dict(row) for row in rows]


def classify(body: str) -> tuple[list[str], bool]:
    lower = body.lower()
    matches = [
        status
        for status, terms in STOCK_TERMS.items()
        if any(term.lower() in lower for term in terms)
    ]
    return matches, len(matches) != 1


def store_for(body: str) -> str | None:
    return next((name for key, name in KNOWN_STORES.items() if key in body), None)


def extract(db_path: Path) -> dict:
    session, posts = read_latest_complete_session(db_path)
    candidates = []
    for post in posts:
        body = post.get("body") or ""
        statuses, status_ambiguous = classify(body)
        if not statuses:
            continue
        match = STATUS_URL.fullmatch(post["post_url"])
        url_id_matches = bool(match and match.group(2) == post["post_id"])
        account_matches = bool(match and match.group(1).casefold() == post["account_handle"].lstrip("@").casefold())
        candidates.append({
            "postId": post["post_id"],
            "postUrl": post["post_url"],
            "accountHandle": post["account_handle"],
            "accountName": post["account_name"],
            "postedAt": snowflake_time(post["post_id"]),
            "statusCandidates": statuses,
            "storeCandidate": store_for(body),
            "productCandidates": PRODUCT_LINE.findall(body),
            "statusAmbiguous": status_ambiguous,
            "postIdentityMatches": url_id_matches and account_matches,
            "reviewRequired": True,
            "body": body,
        })
    return {
        "sessionId": session["id"],
        "capturedAt": session["captured_at"],
        "filters": {
            "adsExcluded": bool(session["ads_excluded"]),
            "retweetsExcluded": bool(session["retweets_excluded"]),
            "programOnly": bool(session["program_only"]),
            "followingVerifiedAt": session["following_verified_at"],
        },
        "candidateCount": len(candidates),
        "candidates": candidates,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB, help="Local X timeline SQLite database")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="Private review candidate JSON")
    args = parser.parse_args()
    result = extract(args.db)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {result['candidateCount']} stock candidates to {args.output}")
    print("The output contains raw post text and must remain local until reviewed.")


if __name__ == "__main__":
    main()
