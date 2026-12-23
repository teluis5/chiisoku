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

/** Display admission dates relative to the reader's JST day, never to the selected tab. */
export function admissionLabel(visit, visitEnd, today, receptionDay) {
  const validDay = day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
    && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
  if (!validDay(visit) || (visitEnd && (!validDay(visitEnd) || visitEnd < visit))) return '入場日は公式案内で確認';
  const short = day => Number(day.slice(5, 7)) + '/' + Number(day.slice(8));
  if (visitEnd && visitEnd !== visit) return short(visit) + '〜' + short(visitEnd) + 'の入場分';
  let relative = '';
  if (today && visit === today) relative = '今日';
  else if (today && visit === nextCalendarDate(today)) relative = '明日';
  else if (receptionDay && visit === receptionDay) relative = '受付当日';
  else if (receptionDay && visit === nextCalendarDate(receptionDay)) relative = '受付翌日';
  return (relative ? relative + '（' + short(visit) + '）' : short(visit)) + 'の入場分';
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
