export type XEmbedMode = 'official' | 'cached' | 'link';

/**
 * サイト全体のX投稿の埋め込み方式を一元管理します。
 * - 'official': X公式埋め込みウィジェット（widgets.js / blockquote）
 * - 'cached':   事前取得JSON（src/data/x-posts/*.json）からの静的カード表示
 * - 'link':     外部スクリプト・外部画像を使わないシンプルなリンクカード
 *
 * 変更する場合は下の1行を書き換えるか、ビルド時の環境変数 X_EMBED_MODE を指定してください。
 */
export const DEFAULT_X_EMBED_MODE: XEmbedMode = 'official';

const VALID_MODES = new Set<XEmbedMode>(['official', 'cached', 'link']);

export function getXEmbedMode(override?: XEmbedMode): XEmbedMode {
  if (override && VALID_MODES.has(override)) return override;
  const envMode = (import.meta.env.X_EMBED_MODE ?? process.env.X_EMBED_MODE) as string | undefined;
  if (envMode && VALID_MODES.has(envMode as XEmbedMode)) return envMode as XEmbedMode;
  return DEFAULT_X_EMBED_MODE;
}
