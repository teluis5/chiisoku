// Public holidays published by the Cabinet Office; refresh when a new year is announced.
const japanHolidays = new Set([
  '2027-01-01', '2027-01-11', '2027-02-11', '2027-02-23', '2027-03-21', '2027-03-22',
  '2027-04-29', '2027-05-03', '2027-05-04', '2027-05-05', '2027-07-19', '2027-08-11',
  '2027-09-20', '2027-09-23', '2027-10-11', '2027-11-03', '2027-11-23',
]);

function tokyoDateParts(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Computes the next ticket sale from the Park's published monthly release rule. */
export function getNextChiikawaParkTicketSale(now = new Date()) {
  const tokyo = tokyoDateParts(now);
  const today = `${tokyo.year}-${tokyo.month}-${tokyo.day}`;
  const hour = Number(tokyo.hour);

  for (let offset = 0; offset < 14; offset += 1) {
    const month = Number(tokyo.month) - 1 + offset;
    const year = Number(tokyo.year) + Math.floor(month / 12);
    const monthIndex = month % 12;
    const nominal = new Date(Date.UTC(year, monthIndex, 15));
    const sale = new Date(nominal);

    while (sale.getUTCDay() === 0 || sale.getUTCDay() === 6 || japanHolidays.has(formatDate(sale))) {
      sale.setUTCDate(sale.getUTCDate() - 1);
    }

    const saleDate = formatDate(sale);
    if (saleDate < today || (saleDate === today && hour >= 12)) continue;

    const ticketMonth = new Date(Date.UTC(year, monthIndex + 2, 1));
    return {
      saleDate,
      ticketMonth: `${ticketMonth.getUTCFullYear()}年${ticketMonth.getUTCMonth() + 1}月`,
      movedEarlier: saleDate !== formatDate(nominal),
    };
  }

  return undefined;
}
