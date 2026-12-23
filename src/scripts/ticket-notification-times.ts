import { noNotificationTime, notificationDayLabels, upcomingNotificationTimes } from '../data/ticket-notification-times';

export function showNotificationTimes(container: HTMLElement, starts: number[], now: number, visit?: string, allStarts: number[] = starts) {
  container.hidden = false;
  const days = notificationDayLabels(upcomingNotificationTimes(starts, now));
  const label = visit ? 'この入場日分の通知予定（日本時間）' : '通知予定（日本時間）';
  const text = days[0] ?? noNotificationTime(starts);
  const heading = container.querySelector<HTMLElement>('[data-times-label]')!;
  const first = container.querySelector<HTMLElement>('[data-first-day]')!;
  if (heading.textContent !== label) heading.textContent = label;
  if (first.textContent !== text) first.textContent = text;
  const details = container.querySelector('details')!;
  const allDays = visit ? notificationDayLabels(upcomingNotificationTimes(allStarts, now)) : days;
  const includeOtherVisits = visit && (allDays.length !== days.length || allDays.some((day, index) => day !== days[index]));
  const more = includeOtherVisits ? allDays : days.slice(1);
  const summary = details.querySelector('summary')!;
  const caption = includeOtherVisits ? 'この整理券全体の通知予定' : '以降の通知予定';
  if (summary.textContent !== caption) summary.textContent = caption;
  details.hidden = !more.length;
  const list = details.querySelector('ul')!;
  if (list.children.length !== more.length || more.some((day, i) => list.children[i].textContent !== day)) {
    list.replaceChildren(...more.map(day => Object.assign(document.createElement('li'), { textContent: day })));
  }
}
