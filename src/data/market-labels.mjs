export function marketLabels(title) {
  const short = title.replace(/^(?:【[^】]+】)*ちいかわ\s+/, '');
  const conditions = short.match(/(?:【[^】]+】)+$/)?.[0] ?? '';
  const prefix = title.match(/^(?:【[^】]+】)+/)?.[0] ?? '';
  return {
    name: short.slice(0, short.length - conditions.length) || title,
    details: (short === title ? '' : prefix) + conditions,
  };
}
