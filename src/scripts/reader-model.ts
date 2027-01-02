// The only fields that may cross the browser boundary. Do not serialize localStorage.
export const life = 'chiisoku:life:v1:';
export const characters = 'chiisoku:characters:v1';
export const itinerary = 'chiisoku:outing-plan:v1';
export const saved = 'chiisoku:event-plans:v1';
export const favorites = 'chiisoku:favorites:v1';
const sets = [characters, saved, favorites];
export type Scope = 'lists' | 'book';
export type Values = Record<string, string>;
export type Copy = { epoch: string; base: Values; data: Values };
export type Session = {
  uid: string;
  instance: string;
  lists: Copy;
  book?: Copy;
  checked: number;
  bookStopped?: boolean;
};

const safeId = /^[a-zA-Z0-9_:.-]{1,180}$/;
const itemId = /^i-[a-z0-9]+$/;
export function scopeOf(key: string): Scope | null {
  if (sets.includes(key) || key === itinerary) return 'lists';
  if (!key.startsWith(life)) return null;
  const suffix = key.slice(life.length);
  if (/^(?:want|star|own):i-[a-z0-9]{1,30}$|^shop:[\w-]{1,140}$/.test(suffix)) return 'lists';
  if (/^budget:\d{4}-(?:0[1-9]|1[0-2])$|^purchase:[\da-f-]{36}$/i.test(suffix)) return 'book';
  return null;
}

function check(test: boolean): asserts test {
  if (!test) throw new Error('invalid-reader-data');
}
function ids(list: unknown, isCharacter = false): string[] {
  check(Array.isArray(list) && list.every(v => typeof v === 'string'
    && (isCharacter ? /^[ぁ-んァ-ヶー一-龠]{1,30}$/.test(v) : safeId.test(v))));
  return [...new Set<string>(list)];
}

// Reconstruct nested objects instead of forwarding other properties, especially free-form notes.
export function clean(key: string, raw: string): string {
  const scope = scopeOf(key);
  check(scope !== null && typeof raw === 'string');
  if (sets.includes(key)) return JSON.stringify(ids(JSON.parse(raw), key === characters));
  if (key === itinerary) {
    const p = JSON.parse(raw);
    check(typeof p.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.date) &&
      typeof p.region === 'string' && p.region.length < 60);
    return JSON.stringify({
      date: p.date, region: p.region, itemIds: ids(p.itemIds),
      checkedTicketIds: ids(p.checkedTicketIds), checkedPackingIds: ids(p.checkedPackingIds),
    });
  }
  if (scope === 'lists') {
    check(/^\d{1,16}$/.test(raw));
    return raw;
  }
  if (key.startsWith(life + 'budget:')) {
    check(/^\d{1,9}$/.test(raw));
    return raw;
  }
  const { id, item, name, date, amount, quantity, memo } = JSON.parse(raw);
  check(key === life + 'purchase:' + id && typeof id === 'string' &&
    typeof item === 'string' && (!item || itemId.test(item)) &&
    typeof name === 'string' && name.length <= 600 &&
    typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) &&
    Number.isSafeInteger(amount) && amount >= 0 && amount <= 999999999 &&
    Number.isSafeInteger(quantity) && quantity > 0 && quantity <= 9999 &&
    typeof memo === 'string' && memo.length <= 100);
  return JSON.stringify({id, item, name, date, amount, quantity, memo});
}

function sanitized(value: unknown, scope: Scope) {
  check(!!value && typeof value === 'object' && !Array.isArray(value));
  const filtered: Values = {};
  for (const [key, raw] of Object.entries(value)) {
    check(scopeOf(key) === scope);
    filtered[key] = clean(key, raw);
  }
  return filtered;
}

export function encode(data: Values, scope: Scope) {
  const payload = JSON.stringify(sanitized(data, scope));
  if (new TextEncoder().encode(payload).length > 800000) throw new Error('reader-limit');
  return payload;
}

export function decode(payload: unknown, scope: Scope) {
  check(typeof payload === 'string');
  return sanitized(JSON.parse(payload), scope);
}
export function equal(a: Values, b: Values) {
  return Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k]);
}

function asList(raw?: string): string[] { return JSON.parse(raw ?? '[]'); }
function combine(before: string[], local: string[], remote: string[]) {
  const old = new Set(before), here = new Set(local), there = new Set(remote);
  return [...new Set([...remote, ...local])].filter(id => !old.has(id) || (here.has(id) && there.has(id)));
}

// A delta against the last acknowledged snapshot keeps an untouched device from
// undoing deletions. Changes to separate entries commute; a shared entry uses the last commit.
export function reconcile(base: Values, local: Values, remote: Values, importing = false): Values {
  const out = { ...remote };
  for (const key of new Set([...Object.keys(base), ...Object.keys(local)])) {
    const old = base[key], value = local[key], other = remote[key];
    if (old === value || value === other) continue;
    if (sets.includes(key) && other !== old) {
      out[key] = JSON.stringify(combine(asList(old), asList(value), asList(other)));
    } else if (importing && other !== undefined) {
      // Never replace an existing itinerary, purchase or budget on the first import.
      continue;
    } else if (value === undefined) {
      delete out[key];
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function dirty(s: Session) {
  return !equal(s.lists.data, s.lists.base) || !!s.book && !equal(s.book.data, s.book.base);
}

export function advance(sent: Copy, current: Copy, confirmed: Values): Copy {
  if (sent.epoch !== current.epoch) throw new Error('reader-stale');
  return { epoch: sent.epoch, base: confirmed, data: reconcile(sent.data, current.data, confirmed) };
}

// After remote opt-out only unsent additions/edits belong on this device.
// Reusing the whole cache would later re-import purchases deleted elsewhere.
export function unsentBook(book: Copy): Values {
  return Object.fromEntries(Object.entries(book.data).filter(([key, value]) =>
    scopeOf(key) === 'book' && value !== book.base[key]));
}
