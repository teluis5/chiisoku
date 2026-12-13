// Shared by the event calendar, popup page, and notification Worker.
const admissionClosures = new Map([
  ['chiikawa-pocket5-ikebukuro-2026', ['2027-01-01']],
  ['chiikawa-pocket5-sendai-2026', ['2027-01-01']],
  ['chiikawa-pocket5-tennoji-2026', ['2026-12-31', '2027-01-01']],
]);

/** @param {string} eventId */
export function ticketAdmissionClosedDates(eventId) {
  return admissionClosures.get(eventId) ?? [];
}

/** @param {string} day A JST calendar date (YYYY-MM-DD), not a timestamp. */
export function nextCalendarDate(day) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/**
 * @param {string} eventId
 * @param {string} day JST calendar date of the reminder.
 * @param {string} firstDay
 * @param {string} lastDay
 */
export function isTicketReminderDay(eventId, day, firstDay, lastDay) {
  if (day < firstDay || day > lastDay) return false;
  const closures = ticketAdmissionClosedDates(eventId);
  return !closures.length || !closures.includes(nextCalendarDate(day));
}
