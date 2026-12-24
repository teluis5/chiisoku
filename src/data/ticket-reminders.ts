import ticketEvents from './ticket-reminders.json' with { type: 'json' };
import { isTicketReminderDay } from './ticket-reminder-dates.js';
import type { CalendarEvent } from './events.ts';
import type { Reception } from './ticket-navigator-view';

type Reminder = (typeof ticketEvents)[number];

export function ticketLinks(event: CalendarEvent | undefined, reminder: Reminder | undefined,
  articleSource?: string, communityUrl?: string, venueUrl?: string) {
  return {
    applicationUrl: event?.ticketApplicationUrl || reminder?.lineUrl,
    officialUrl: (event?.reservationPriority ? event.officialUrl : undefined)
      || articleSource || communityUrl || event?.officialUrl || venueUrl,
  };
}

export function reminderReceptions(reminder: Reminder | undefined, visit: string): Reception[] {
  if (!reminder) return [];
  const eve = new Date(Date.parse(visit + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  if (!isTicketReminderDay(reminder.id, eve, reminder.firstReminderDate, reminder.lastReminderDate)) return [];
  const at = `${String(reminder.hour).padStart(2, '0')}:${String(reminder.minute).padStart(2, '0')}`;
  const result: Reception[] = [];
  for (const slot of reminder.entryRules.slots) {
    if (slot.useReminderTime) {
      result.push({ day: eve, at, visit, label: 'LINE整理券', slot: slot.entry, notify: true });
    } else if (slot.application) {
      result.push({ day: visit, at: '', visit, label: 'LINE整理券', slot: slot.entry, note: slot.application });
    }
  }
  return result;
}

export function reminderDescription(id: string): string {
  const reminder = ticketEvents.find(item => item.id === id);
  if (!reminder) return '入場整理券の配布日や受付方法は公式案内をご確認ください。';
  const first = reminder.entryRules.slots[0];
  const time = `${String(reminder.hour).padStart(2, '0')}:${String(reminder.minute).padStart(2, '0')}`;
  return `${first.entry}の入場枠は前日${time}に受付開始`;
}
