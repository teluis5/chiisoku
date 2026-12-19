import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const BRACKET_OR_PUNCT = /[（「『【［〔〈《）」「』】］〕〉》、。・！？：；]/;
const JP_CHAR = /[\u3000-\u303F\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\uFF00-\uFFEF]/;
const FENCE_RE = /^\s*(`{3,}|~{3,})/;

function sanitizePlainSegment(segment) {
  let out = segment;

  // 1. CommonMarkで平文露出しやすい **...** を <strong>...</strong> に変換
  out = out.replace(/\*\*([^*\r\n]+?)\*\*/g, (match, inner, offset, str) => {
    const prev = offset > 0 ? str[offset - 1] : '';
    const next = offset + match.length < str.length ? str[offset + match.length] : '';
    const hasPunct = BRACKET_OR_PUNCT.test(inner);
    const touchesJp = JP_CHAR.test(prev) || JP_CHAR.test(next);
    if (hasPunct || touchesJp) {
      return `<strong>${inner}</strong>`;
    }
    return match;
  });

  // 2. 括弧・句読点を含む、または日本語と隣接する ~~...~~ を <del>...</del> に変換
  out = out.replace(/~~([^~\r\n]+?)~~/g, (match, inner, offset, str) => {
    const prev = offset > 0 ? str[offset - 1] : '';
    const next = offset + match.length < str.length ? str[offset + match.length] : '';
    if (BRACKET_OR_PUNCT.test(inner) || JP_CHAR.test(prev) || JP_CHAR.test(next)) {
      return `<del>${inner}</del>`;
    }
    return match;
  });

  return out;
}

function sanitizeLineOutsideCode(line) {
  // HTML/JSXコメント化（<!-- ... --> -> {/* ... */}）
  let out = line.replace(/<!--([\s\S]*?)-->/g, '{/*$1*/}');

  // 重複ID属性の解消: <h2 id="ticket"><span id="ticket"></span> -> <h2 id="ticket">
  out = out.replace(/<(h[1-6])\s+id="([^"]+)">\s*<span\s+id="\2">\s*<\/span>/gi, '<$1 id="$2">');

  // エスケープされた JSX 属性クォートの修復
  out = out.replace(/<[A-Za-z][^>]*>/g, (tag) =>
    tag.replace(/=\\(["'])([^\r\n]*?)\\\1/g, '=$1$2$1')
  );

  // 未閉じ HTML 空要素タグの自己終了化 (<br>, <hr>, <img ...>)
  out = out.replace(/<(br|hr)(\s[^>]*)?>/gi, (match, name, attrs = '') => {
    if (/\/\s*>$/.test(match)) return match;
    return `<${name}${attrs.trimEnd()} />`;
  });
  out = out.replace(/<img\b([^>]*)>/gi, (match, attrs) => {
    if (/\/\s*>$/.test(match)) return match;
    return `<img${attrs.trimEnd()} />`;
  });

  // HTML/JSXタグ・JSXコメント・インラインコードを保護しつつプレーン部分だけ ** / ~~ を置換
  const parts = out.split(/(`[^`]*`|\{\/\*[\s\S]*?\*\/\}|<[^>]+>)/g);
  return parts
    .map((part, idx) => (idx % 2 === 1 ? part : sanitizePlainSegment(part)))
    .join('');
}

export function sanitizeMdxContent(source) {
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = source.split(/\r?\n/);
  let fenceToken = null;
  let inFrontmatter = false;
  let lineIndex = 0;

  const result = lines.map((line) => {
    const i = lineIndex++;
    if (i === 0 && line.trim() === '---') {
      inFrontmatter = true;
      return line;
    }
    if (inFrontmatter) {
      if (line.trim() === '---') inFrontmatter = false;
      return line;
    }

    const fenceMatch = line.match(FENCE_RE);
    if (fenceMatch) {
      const token = fenceMatch[1];
      if (!fenceToken) {
        fenceToken = token;
      } else if (token[0] === fenceToken[0] && token.length >= fenceToken.length) {
        fenceToken = null;
      }
      return line;
    }
    if (fenceToken) return line;
    if (/^\s*(import|export)\s/.test(line)) return line;

    return sanitizeLineOutsideCode(line);
  });

  return result.join(eol);
}

function collectMdxFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectMdxFiles(full, out);
    else if (entry.name.toLowerCase().endsWith('.mdx')) out.push(full);
  }
  return out;
}

export function sanitizeMdxDirectory(rootDir = resolve(process.cwd(), 'src/content')) {
  const files = collectMdxFiles(rootDir);
  const changed = [];
  for (const file of files) {
    const original = readFileSync(file, 'utf8');
    const sanitized = sanitizeMdxContent(original);
    if (sanitized !== original) {
      writeFileSync(file, sanitized, 'utf8');
      changed.push(relative(process.cwd(), file));
    }
  }
  if (changed.length > 0) {
    console.log(`[mdx-sanitize] 自動修正 ${changed.length} 件: ${changed.join(', ')}`);
  } else {
    console.log(`[mdx-sanitize] 検査完了（修正不要）: ${files.length} ファイル`);
  }
  return { total: files.length, changed };
}

export default function mdxSanitize() {
  sanitizeMdxDirectory();
  return {
    name: 'mdx-sanitize',
    hooks: {
      'astro:config:setup': () => {
        sanitizeMdxDirectory();
      },
    },
  };
}

// 単体CLI実行サポート
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  sanitizeMdxDirectory();
}
