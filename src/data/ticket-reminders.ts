import ticketEvents from './ticket-reminders.json';
export function reminderDescription(id: string): string {
  const reminder = ticketEvents.find(item => item.id === id);
  if (!reminder) return '入場整理券の配布日や受付方法は公式案内をご確認ください。';
  const first = reminder.entryRules.slots[0];
  const time = `${String(reminder.hour).padStart(2, '0')}:${String(reminder.minute).padStart(2, '0')}`;
  return `${first.entry}の入場枠は前日${time}に受付開始`;
}
