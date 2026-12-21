import updates from './editorial-updates.json' with { type: 'json' };

export type EditorialUpdate = {
  target: string;
  topic: 'lineup' | 'sales' | 'benefit' | 'visit';
  date: string;
  publishedOn?: string;
  validThrough?: string;
  title: string;
  paragraphs: string[];
  source: string;
  sourceLabel: string;
};

const validDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day)
  && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;

export function validateUpdates(rows: EditorialUpdate[], targets?: Set<string>) {
  const slots = new Set<string>();
  for (const row of rows) {
    const key = row.target + ':' + row.topic;
    if (slots.has(key) || !/^(lineup|sales|benefit|visit)$/.test(row.topic)
      || !row.target?.startsWith('/') || (targets && !targets.has(row.target))) {
      throw new Error('Unknown or duplicate editorial update: ' + key);
    }
    slots.add(key);
    const url = new URL(row.source);
    if (url.protocol !== 'https:' || url.username || url.password
      || !validDay(row.date) || (row.publishedOn !== undefined && (!validDay(row.publishedOn) || row.publishedOn > row.date))
      || (row.validThrough !== undefined && (!validDay(row.validThrough) || row.validThrough < row.date))
      || !Array.isArray(row.paragraphs) || row.paragraphs.length < 1 || row.paragraphs.length > 4
      || [row.title, ...row.paragraphs, row.sourceLabel].some(value =>
        typeof value !== 'string' || !value.trim() || value.length > 450 || /[<>]/.test(value))) {
      throw new Error('Invalid editorial update: ' + key);
    }
  }
}

export const editorialUpdates = updates as EditorialUpdate[];
export const updatesFor = (target: string) => editorialUpdates.filter(row => row.target === target)
  .sort((a, b) => b.date.localeCompare(a.date));
