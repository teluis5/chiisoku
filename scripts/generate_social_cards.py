"""Generate article-specific Open Graph PNG cards from src/data/news.ts."""

from __future__ import annotations

import os
import re
import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'src' / 'data' / 'news.ts'
OUTPUT = ROOT / 'public' / 'og' / 'news'
WIDTH, HEIGHT = 1200, 630

PALETTES = {
    'ポップアップ': ('#f8e8eb', '#a54158'),
    'グッズ': ('#e8f1f6', '#315f7c'),
    'コラボ': ('#f7f0df', '#83652b'),
    '店舗・カフェ': ('#f0e9e3', '#71543e'),
    'アニメ・映画': ('#eee9f5', '#665188'),
    'ゲーム': ('#e8f1e9', '#476b4b'),
}


def array_objects(source: str, marker: str) -> list[str]:
    start = source.index(marker)
    cursor = source.index('= [', start) + 3
    objects: list[str] = []
    depth = 0
    object_start = -1
    quote = ''
    escaped = False
    while cursor < len(source):
        char = source[cursor]
        if quote:
            if escaped:
                escaped = False
            elif char == '\\':
                escaped = True
            elif char == quote:
                quote = ''
        elif char in "'\"`":
            quote = char
        elif char == '{':
            if depth == 0:
                object_start = cursor
            depth += 1
        elif char == '}':
            depth -= 1
            if depth == 0 and object_start >= 0:
                objects.append(source[object_start:cursor + 1])
                object_start = -1
        elif char == ']' and depth == 0:
            break
        cursor += 1
    return objects


def string_property(source: str, key: str) -> str:
    match = re.search(rf'\b{re.escape(key)}\s*:\s*([\'"`])', source)
    if not match:
        return ''
    quote = match.group(1)
    cursor = match.end()
    chars: list[str] = []
    escaped = False
    while cursor < len(source):
        char = source[cursor]
        if escaped:
            chars.append({'n': '\n', 'r': '\r', 't': '\t'}.get(char, char))
            escaped = False
        elif char == '\\':
            escaped = True
        elif char == quote:
            break
        else:
            chars.append(char)
        cursor += 1
    return ''.join(chars)


def article_records() -> list[dict[str, str]]:
    source = SOURCE.read_text(encoding='utf-8')
    records = []
    for block in array_objects(source, 'const newsItems'):
        slug = string_property(block, 'slug')
        if not slug:
            continue
        category = string_property(block, 'category')
        title = string_property(block, 'title')
        summary = string_property(block, 'summary')
        date = string_property(block, 'date')
        event_title = re.search(r'eventTitle\s*:\s*\{([^}]*)\}', block, re.DOTALL)
        if not title and event_title:
            name = string_property(event_title.group(1), 'eventName')
            venue = string_property(event_title.group(1), 'venue')
            title = f'{name}｜{venue}' if name and venue else name or venue
        if not title:
            title = slug.replace('-', ' ')
        records.append({'slug': slug, 'category': category, 'title': title, 'summary': summary, 'date': date})
    return records


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    configured = os.environ.get('CHIISOKU_JP_FONT')
    candidates = [configured] if configured else []
    candidates += [
        r'C:\Windows\Fonts\YuGothB.ttc' if bold else r'C:\Windows\Fonts\YuGothR.ttc',
        r'C:\Windows\Fonts\meiryob.ttc' if bold else r'C:\Windows\Fonts\meiryo.ttc',
        '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc' if bold else '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
    ]
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return ImageFont.truetype(candidate, size=size)
    raise RuntimeError('日本語フォントがありません。CHIISOKU_JP_FONT に日本語フォントを指定してください。')


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_width: int, max_lines: int) -> list[str]:
    lines: list[str] = []
    current = ''
    for char in text.replace('\n', ' '):
        if char == '\r':
            continue
        if current and draw.textlength(current + char, font=font) > max_width:
            lines.append(current)
            current = char
            if len(lines) >= max_lines:
                break
        else:
            current += char
    else:
        if current:
            lines.append(current)
    if len(lines) == max_lines and text and ''.join(lines).replace(' ', '') != text.replace(' ', ''):
        lines[-1] = lines[-1].rstrip('。、｜・') + '…'
    return lines[:max_lines]


def draw_card(record: dict[str, str], target: Path) -> None:
    tint, accent = PALETTES.get(record['category'], ('#f8e8eb', '#a54158'))
    image = Image.new('RGB', (WIDTH, HEIGHT), '#f5efe8')
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((24, 24, WIDTH - 24, HEIGHT - 24), radius=28, fill='#fffdf9', outline='#e9e0d8', width=2)

    # Subtle geometric decoration keeps the card readable without unlicensed character art.
    draw.ellipse((930, 295, 1190, 555), fill=tint)
    draw.ellipse((1000, 360, 1120, 480), fill='#fffdf9')
    draw.rounded_rectangle((64, 68, 270, 110), radius=21, fill=accent)
    draw.text((84, 76), 'ちいかわ情報', font=load_font(21, True), fill='#ffffff')
    draw.text((296, 78), record['category'] or 'ニュース', font=load_font(20, True), fill=accent)
    draw.text((890, 76), 'ちいそく', font=load_font(28, True), fill=accent)
    draw.text((1002, 84), 'chiisoku.com', font=load_font(15), fill='#6d6260')

    title_length = len(record['title'])
    title_size = 55 if title_length > 32 else 62 if title_length > 22 else 70
    title_font = load_font(title_size, True)
    title_lines = wrap_text(draw, record['title'], title_font, 1000, 3)
    y = 164
    line_height = title_size + 14
    for line in title_lines:
        draw.text((68, y), line, font=title_font, fill='#342d2c')
        y += line_height

    summary = record['summary'] or '開催情報・最新のお知らせをまとめてチェック。'
    summary_font = load_font(24)
    summary_lines = wrap_text(draw, summary, summary_font, 1000, 2)
    summary_y = max(350, y + 12)
    for line in summary_lines:
        draw.text((70, summary_y), line, font=summary_font, fill='#6d6260')
        summary_y += 36

    draw.line((68, 520, 1132, 520), fill='#e9e0d8', width=2)
    draw.text((70, 542), 'ちいかわの「気になる」を、見逃さない。', font=load_font(19, True), fill=accent)
    if record['date']:
        draw.text((965, 545), record['date'].replace('-', '.'), font=load_font(17), fill='#6d6260')

    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, format='PNG', optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser(description='news.tsの記事からSNS用PNGカードを生成します。')
    parser.add_argument('--slug', action='append', help='このslugだけを生成（複数指定可）')
    args = parser.parse_args()
    records = article_records()
    if args.slug:
        requested = set(args.slug)
        records = [record for record in records if record['slug'] in requested]
        found = {record['slug'] for record in records}
        if found != requested:
            raise RuntimeError(f"news.tsに見つからないslug: {', '.join(sorted(requested - found))}")
    if not records:
        raise RuntimeError(f'記事データを読み取れません: {SOURCE}')
    for record in records:
        draw_card(record, OUTPUT / f"{record['slug']}.png")
    print(f'{len(records)}件のSNSシェア画像を生成しました: {OUTPUT}')


if __name__ == '__main__':
    main()
