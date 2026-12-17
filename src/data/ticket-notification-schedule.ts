import { createHash } from 'node:crypto';
import { getNavigatorEvents } from './ticket-navigator';

export type TicketPreferenceGroup = {
  id: string;
  prefecture: string;
  venue: string;
  series: string;
  advance: boolean;
  sameDays: Record<string, string>;
  events: string[];
};

export function getTicketNotificationSchedule(today: string) {
  const groups = new Map<string, TicketPreferenceGroup>();
  const receptions = getNavigatorEvents(today).flatMap(event => {
    const series = event.series === '地域イベント' && /^ちいかわ\s*わーくしょっぷのじかん[（(]/.test(event.title)
      ? 'ちいかわ わーくしょっぷのじかん'
      : ['その他', '地域イベント'].includes(event.series) ? event.title : event.series;
    const key = [event.prefecture, event.venue, series].map(value => value.normalize('NFKC').trim().replace(/\s+/g, ' '));
    const groupId = key[0] && key[1] && key[2] ? createHash('sha256').update(JSON.stringify(key)).digest('hex').slice(0, 32) : null;
    const rows = event.receptions.filter(reception => reception.day >= today && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(reception.at));
    return rows.map(reception => {
      const advance = reception.day < (reception.visit ?? event.start);
      if (groupId) {
        const group = groups.get(groupId) ?? {
          id: groupId, venue: event.venue, prefecture: event.prefecture, series, advance: false, sameDays: {}, events: [],
        };
        if (!group.events.includes(event.id)) group.events.push(event.id);
        if (advance) group.advance = true;
        if (!advance && (group.sameDays[reception.day] ?? '') < reception.at) group.sameDays[reception.day] = reception.at;
        groups.set(groupId, group);
      }
      return {
        id: event.id,
        title: event.venue && !event.title.includes(event.venue) ? event.title + ' ' + event.venue : event.title,
        day: reception.day,
        at: reception.at,
        description: [reception.label, reception.slot].filter(Boolean).join('・'),
        advance,
        scope: groupId ? groupId + '/' + (advance ? 'advance' : reception.day) : null,
      };
    });
  });
  const options = [...groups.values()].sort((a, b) => (a.venue + a.series).localeCompare(b.venue + b.series, 'ja'));
  return { version: 2, receptions, groups: options };
}
