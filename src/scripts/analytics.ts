import { originalPath } from '../data/i18n.mjs';

// The existing GTM container loads this Google tag. Do not issue a second config/page_view.
const measurementId = 'G-60QR8DNX5H';

type EventName = 'chiisoku_navigation' | 'ticket_apply_click' | 'official_site_click'
  | 'favorite_add' | 'favorite_remove' | 'outing_save' | 'outing_remove'
  | 'planner_open' | 'planner_add' | 'planner_remove' | 'planner_reorder'
  | 'ticket_notification_impression' | 'ticket_notification_click' | 'ticket_notification_result'
  | 'ticket_calendar_add' | 'affiliate_impression' | 'affiliate_click' | 'mercari_search_click';
type Fields = { navigation_type?: string; destination_path?: string; link_domain?: string; link_position?: string; item_count?: number; event_id?: string; outcome?: string; sales_channel?: string };

export function track(name: EventName, fields: Fields = {}) {
  if (location.hostname !== 'chiisoku.com' || document.documentElement.dataset.admin !== 'false') return;
  const { gtag } = window as Window & { gtag?: (...args: unknown[]) => void };
  // No form values, calendar dates, planner notes, query strings or external URLs.
  try {
    gtag?.('event', name, { send_to: measurementId, source_path: location.pathname, ...fields });
  } catch { /* Measurement must never interrupt navigation or saving. */ }
}

export function trackLink(event: MouseEvent) {
  if (event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!link || !/^https?:$/.test(link.protocol)) return;
  const source = originalPath(location.pathname);
  if (link.origin !== location.origin) {
    const salesChannel = link.dataset.salesChannel;
    if (salesChannel === 'mercari' && link.origin === 'https://jp.mercari.com' && link.pathname === '/search') {
      track('mercari_search_click', { sales_channel: salesChannel, link_position: link.dataset.linkPosition });
      if (link.relList.contains('sponsored') && new URL(link.href).searchParams.get('afid')) {
        track('affiliate_click', { sales_channel: salesChannel, link_position: link.dataset.linkPosition });
      }
      return;
    }
    if (salesChannel === 'rakuten' || salesChannel === 'amazon') {
      track('affiliate_click', { sales_channel: salesChannel, link_position: link.dataset.linkPosition });
    }
    if (source.startsWith('/tickets/') && link.matches('.ticket-link')) {
      track('ticket_apply_click', { link_domain: link.hostname });
    } else if (link.matches('[data-official], [data-official] a, .shop-official-link, .stock-source, .source-link')
        || (source.startsWith('/tickets/') && link.closest('main'))
        || (link.closest('main') && /^(chiikawa-info\.jp|chiikawamarket\.jp|chiikawabakery\.jp|jp\.chiikawa-pocket\.com|chiikawa-pocket-goods-store\.com|chiikawapark-tokyo\.jp)$/.test(link.hostname))) {
      track('official_site_click', { link_domain: link.hostname });
    }
    return;
  }
  const destination = originalPath(link.pathname);
  const action = link.dataset.navigationType || (source === '/popup/' && destination.startsWith('/news/') ? 'popup_to_article'
    : source.startsWith('/news/') && destination.startsWith('/tickets/') ? 'article_to_ticket'
    : destination === '/stock/' && source !== destination ? 'to_stock'
    : destination.startsWith('/events/area/') && source !== destination ? 'to_area'
    : destination.startsWith('/guides/') && source !== destination ? 'to_guide' : '');
  if (action) track('chiisoku_navigation', { navigation_type: action, destination_path: destination, link_position: link.dataset.linkPosition });
}
