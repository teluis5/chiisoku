// The chosen admission date and the confirmed application destination are saved together.
export function watchChoice(visit, links = []) {
  const link = links.find(item => item.start <= visit && visit <= item.end);
  return visit + '/' + (link?.key || '-');
}

export function matchesWatchChoice(choice, row, links = []) {
  if (!choice || !row.visit) return false;
  const [visit, key] = choice.split('/');
  const end = row.visitEnd ?? row.visit;
  const chosen = row.visit <= visit && visit <= end;
  if (row.day === visit && chosen) return true;
  if (row.day >= row.visit || key === 'ended') return false;
  const eve = new Date(Date.parse(row.visit + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  const period = links.find(link => link.start <= row.visit && row.visit <= link.end);
  if (row.day === eve && row.visit === end && key !== '-') {
    const first = visit < row.visit ? visit : row.visit;
    const last = visit > row.visit ? visit : row.visit;
    return period?.key === key && !links.some(link => link.key !== key && link.start <= last && first <= link.end);
  }
  return chosen && (key === '-' || watchChoice(visit, links) === choice);
}
