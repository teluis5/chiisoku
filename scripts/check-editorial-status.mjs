import { events, getTicketStatus } from '../src/data/events.ts';
import reminders from '../src/data/ticket-reminders.json' with { type: 'json' };
import { isTicketReminderDay, nextCalendarDate } from '../src/data/ticket-reminder-dates.js';

const asDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const date = process.argv.find(arg => asDate(arg)) ?? new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Tokyo', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());
const tomorrow = nextCalendarDate(date);
const tomorrowTickets = events.filter(event => event.category === 'イベント' && event.start <= tomorrow && event.end >= tomorrow && getTicketStatus(event, tomorrow) === 'required');
console.log(`受付確認 ${date}（翌日来場 ${tomorrow}）`);
for (const event of tomorrowTickets) {
  const reminder = reminders.find(item => item.id === event.id);
  if (!reminder || !isTicketReminderDay(event.id, date, reminder.firstReminderDate, reminder.lastReminderDate)) {
    console.log(`[要確認] ${event.venueLabel ?? event.title}：前日通知の設定なし。受付時刻・案内先を確認`);
  }
}
for (const reminder of reminders) {
  if (!isTicketReminderDay(reminder.id, date, reminder.firstReminderDate, reminder.lastReminderDate)) continue;
  const event = events.find(item => item.id === reminder.id);
  if (!event || getTicketStatus(event, tomorrow) !== 'required') {
    console.log(`[不整合] ${reminder.id}：翌日の整理券対象データがない日の通知予定`);
    process.exitCode = 1;
  } else {
    console.log(`[通知予定] ${String(reminder.hour).padStart(2,'0')}:${String(reminder.minute).padStart(2,'0')} 受付　${reminder.title}　/tickets/#event=${reminder.id}`);
  }
}
if (process.argv.includes('--production-market')) {
  try {
    const response = await fetch('https://notify.chiisoku.com/market-events', { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    const { lastCheckedAt, status } = await response.json();
    const ready = (status === undefined || status === 'ready') && Number(lastCheckedAt) > 0 && Date.now() - Number(lastCheckedAt) <= 90 * 60_000;
    console.log(ready ? '[正常] 公式通販の最新取得あり' : '[要確認] 公式通販の最新取得なし');
  } catch {
    console.log('[要確認] 公式通販の状態APIに接続できません');
  }
}
