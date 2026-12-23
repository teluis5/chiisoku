import type { NavigatorEvent, Reception } from './ticket-navigator-view';

const dayFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric', weekday: 'short',
});
const clockFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function individualReceptionIsTimed(event: NavigatorEvent, row: Reception) {
  return !row.conditional && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.at)
    && !(row.visit && row.visit === (row.visitEnd ?? row.visit) && event.periods.some(period =>
      period.start <= row.visit! && row.visit! <= period.end && (period.status === 'free' || period.status === 'closed')
    ));
}

export const receptionStart = (row: { day: string; at: string }) => Date.parse(row.day + 'T' + row.at + ':00+09:00');

export function individualStarts(event: NavigatorEvent, rows: Reception[]) {
  return rows.filter(row => individualReceptionIsTimed(event, row)).map(receptionStart);
}

export function upcomingNotificationTimes(starts: number[], now: number): number[] {
  const reminders = new Set(starts.flatMap(start => [start - 600_000, start - 300_000]).filter(time => time > now));
  return [...reminders].sort((a, b) => a - b);
}

export function notificationDayLabels(times: number[]): string[] {
  const byDay = new Map<string, string[]>();
  for (const time of times) {
    const day = dayFormat.format(time);
    const times = byDay.get(day) ?? [];
    times.push(clockFormat.format(time));
    byDay.set(day, times);
  }
  return [...byDay].map(([day, times]) => day + ' ' + times.join('・'));
}

export function noNotificationTime(starts: number[]) {
  return starts.length ? '確定分の通知時刻は過ぎました' : '通知日時は未定です';
}
