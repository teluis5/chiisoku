#!/usr/bin/env python3
"""Refresh the static article ranking from the workspace's GA4 report access."""

from __future__ import annotations

import argparse
import importlib.util
import json
import re
import sys
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent
WORKSPACE_ROOT = REPO_ROOT.parent.parent
GA4_SCRIPT = WORKSPACE_ROOT / "5_script" / "fetch_ga4_report.py"
OUTPUT = REPO_ROOT / "src" / "data" / "popular-articles.json"
ARTICLE_PATH = re.compile(r"^/news/([^/?#]+)/?$")


def load_ga4_helper():
    if not GA4_SCRIPT.is_file():
        raise FileNotFoundError(f"GA4 helper not found: {GA4_SCRIPT}")
    spec = importlib.util.spec_from_file_location("chiisoku_ga4_report", GA4_SCRIPT)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Could not load GA4 helper: {GA4_SCRIPT}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> int:
    parser = argparse.ArgumentParser(description="GA4の閲覧数から人気記事ランキングを更新します")
    parser.add_argument("--days", type=int, default=30, help="集計日数（今日を除く、初期値: 30）")
    args = parser.parse_args()
    if args.days < 1:
        parser.error("--days は1以上を指定してください")

    try:
        ga4 = load_ga4_helper()
        property_id = ga4.PROPERTIES["chiisoku"]
        token = ga4.get_access_token(ga4.DEFAULT_KEY_PATH)
        body = {
            "dateRanges": [{"startDate": f"{args.days}daysAgo", "endDate": "yesterday"}],
            "dimensions": [{"name": "hostName"}, {"name": "pagePath"}],
            "metrics": [{"name": "screenPageViews"}, {"name": "activeUsers"}],
            "dimensionFilter": {
                "filter": {
                    "fieldName": "hostName",
                    "stringFilter": {"matchType": "EXACT", "value": "chiisoku.com"},
                }
            },
            "limit": 500,
        }
        report = ga4.run_ga4_report(token, property_id, body)
    except Exception as error:
        print(f"GA4 report failed: {error}", file=sys.stderr)
        return 1

    by_slug: dict[str, dict[str, int | str]] = {}
    for row in report.get("rows", []):
        path = row["dimensionValues"][1]["value"]
        match = ARTICLE_PATH.fullmatch(path)
        if not match:
            continue
        slug = match.group(1)
        views = int(row["metricValues"][0]["value"])
        users = int(row["metricValues"][1]["value"])
        current = by_slug.setdefault(slug, {"slug": slug, "views": 0, "users": 0})
        current["views"] = int(current["views"]) + views
        current["users"] = int(current["users"]) + users

    entries = sorted(
        by_slug.values(),
        key=lambda entry: (-int(entry["views"]), -int(entry["users"]), str(entry["slug"])),
    )
    tokyo_today = datetime.now(ZoneInfo("Asia/Tokyo")).date()
    data = {
        "updatedAt": tokyo_today.isoformat(),
        "through": (tokyo_today - timedelta(days=1)).isoformat(),
        "windowDays": args.days,
        "metric": "screenPageViews",
        "hostname": "chiisoku.com",
        "entries": entries[:20],
    }
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    relative_output = OUTPUT.relative_to(REPO_ROOT)
    print(f"Updated {len(data['entries'])} article ranks from {len(report.get('rows', []))} GA4 pages: {relative_output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
