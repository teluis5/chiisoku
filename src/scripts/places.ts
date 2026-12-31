import 'leaflet/dist/leaflet.css';
import type { LayerGroup, Map as LeafletMap, Marker } from 'leaflet';
import type { Place } from '../pages/places.json';
import { straightLineDistanceKm } from '../data/distance';
import { japanDate } from '../data/event-title';
import { shortDate } from '../data/life-dates';
import { visitRows } from '../data/store-visit-schedule';
import { normalizeSearch } from '../data/store-stock-display';
import { dayRollover, marked, onChange, plans, refreshMarks } from './life-local';
import { action, el, fields, link, mark, plannerLink, retry } from './life-ui';
import { visitStopped } from './visit-card';

const get = (id: string) => document.getElementById('place-' + id)!;
const area = get('area') as HTMLSelectElement;
const kind = get('kind') as HTMLSelectElement;
const day = get('day') as HTMLInputElement;
const search = get('text') as HTMLInputElement;
const near = get('near') as HTMLButtonElement;
const notice = get('notice');
const beforeLocation = notice.textContent;
let origin: {latitude:number; longitude:number} | undefined;
let generation = 0;
let L: typeof import('leaflet');
let map: LeafletMap;
let pins: LayerGroup;
const markers = new Map<string, Marker>();
const locatable = (row: Place) => Number.isFinite(row.latitude) && Number.isFinite(row.longitude);
const stopped = (row: Place) => (row.visit && visitStopped(row.visit, day.value))
  || row.admissionPeriods?.some(p => p.start <= day.value && day.value <= p.end && p.status === 'closed');
const distance = (row: Place) => origin && locatable(row)
  ? straightLineDistanceKm(origin.latitude, origin.longitude, row.latitude!, row.longitude!) : Infinity;

function showPoints(rows: Place[], refit: boolean) {
  if (!map) return;
  pins.clearLayers();
  markers.clear();
  const groups = new Map<string, Place[]>();
  for (const row of rows.filter(locatable)) {
    const key = row.latitude + '/' + row.longitude;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  const bounds = L.latLngBounds([]);
  for (const group of groups.values()) {
    const row = group[0];
    const coords: [number, number] = [row.latitude!, row.longitude!];
    const popup = el('div');
    const allStores = group.every(p => p.store);
    const category = allStores ? '' : group.some(p => p.store) ? ' place-both' : ' place-event';
    const name = row.title + (group.length > 1 ? ' ほか' + (group.length - 1) + '件' : '');
    const pin = L.marker(coords, {title: name, alt: name, icon: L.divIcon({
      className: 'place-marker' + category, iconSize: [30,30], html: group.length > 1 ? String(group.length) : '',
    })}).addTo(pins);
    pin.getElement()?.setAttribute('aria-label', name);
    for (const place of group) {
      popup.append(link(place.href, place.title));
      if (stopped(place)) popup.append(el('span', '', admission(place)));
      else popup.append(plannerLink(place.id, day.value));
      markers.set(place.id, pin);
    }
    pin.bindPopup(popup, {maxHeight: 190});
    bounds.extend(coords);
  }
  if (refit && bounds.isValid()) map.fitBounds(bounds, {padding: [25,25], maxZoom: 15, animate: false});
  else if (refit) map.setView([36,137], 5, {animate:false});
}
function admission(row: Place) {
  if (row.visit && (row.store || visitStopped(row.visit, day.value))) {
    const entry = visitRows(row.visit, day.value)[0];
    return '入店　' + entry.method + (entry.reception === '—' ? '' : ' ／ 受付 ' + entry.reception);
  }
  const status = row.admissionPeriods?.find(p => p.start <= day.value && day.value <= p.end)?.status ?? 'unknown';
  const labels = {required:'整理券必要', free:'整理券不要', 'entry-required':'入場券必要',
    'reservation-priority':'予約優先', unknown:'入場方法は未確認', closed:'休業'};
  const after = status === 'required' && row.freeEntryFrom?.[day.value];
  return labels[status] + (after ? '（' + after + 'から自由入店）' : '');
}
function card(row: Place) {
  const node = el('article', 'life-card');
  const title = el('h3');
  title.append(link(row.href, row.title));
  const num = distance(row);
  const distanceLabel = Number.isFinite(num) ? '直線 約' + num.toFixed(1) + 'km' : '';
  node.append(fields(el('small','life-muted'), [row.prefecture, row.kindLabel, distanceLabel]), title);
  if (row.place) node.append(el('p', '', row.place));
  if (!row.store && row.start && row.end) node.append(el('p', '', shortDate(row.start) + '〜' + shortDate(row.end)));
  node.append(el('p', 'life-post', admission(row)));
  const buttons = el('div', 'life-actions');
  if (markers.has(row.id)) buttons.append(action('地図で見る', () => {
    const pin = markers.get(row.id)!;
    get('map').scrollIntoView({block:'center'});
    map.setView(pin.getLatLng(), 16, {animate:false});
    pin.openPopup();
  }));
  if (row.mapUrl) buttons.append(link(row.mapUrl, '経路を調べる ↗', 'life-btn'));
  if (row.follow) buttons.append(mark('shop',row.id));
  if (!stopped(row)) buttons.append(plannerLink(row.id,day.value));
  node.append(buttons);
  return node;
}
async function start(places: Place[]) {
  let limit = 12;
  day.min = day.value = japanDate();
  area.append(...[...new Set(places.map(row => row.prefecture).filter(Boolean))].sort((a,b) => a!.localeCompare(b!, 'ja')).map(p => new Option(p,p)));
  function draw(refit = true) {
    const saved = plans().ids;
    const query = search.value.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
    const rows = day.validity.valid ? places.filter(row => {
      if ((row.start && day.value < row.start) || (row.end && day.value > row.end)) return false;
      if (area.value && row.prefecture !== area.value) return false;
      if (kind.value === 'shop' && !row.store || kind.value === 'event' && row.store ||
        kind.value === 'follow' && !marked('shop', row.id) || kind.value === 'saved' && !saved.has(row.id)) return false;
      const text = normalizeSearch([row.title,row.prefecture,row.place,row.region].filter(Boolean).join(' '));
      return query.every(term => text.includes(term));
    }) : [];
    rows.sort((a,b) => Number(Boolean(stopped(a))) - Number(Boolean(stopped(b))) || (origin ? distance(a) - distance(b) : 0));
    const plotted = rows.filter(locatable).length;
    get('count').textContent = !day.validity.valid ? '今日以降の日付を選択してください'
      : rows.length ? '掲載 ' + rows.length + '件　地図上 ' + plotted + '件' : '条件に合うおでかけ先がありません';
    showPoints(rows, refit);
    get('list').replaceChildren(...rows.slice(0,limit).map(card));
    get('more').hidden = rows.length <= limit;
    near.setAttribute('aria-pressed', String(Boolean(origin)));
    refreshMarks();
  }
  const filter = () => { limit = 12; draw(); };
  for (const select of [day, area, kind]) select.onchange = filter;
  search.oninput = filter;
  get('more').onclick = () => { limit += 12; draw(false); };
  function clearPosition() {
    generation++;
    origin = undefined;
    near.disabled = false;
    notice.textContent = beforeLocation;
  }
  get('reset').onclick = () => {
    day.min = day.value = japanDate();
    area.value = kind.value = search.value = '';
    clearPosition();
    filter();
  };
  near.onclick = () => {
    if (origin) { clearPosition(); draw(false); return; }
    if (!navigator.geolocation) { notice.textContent = 'このブラウザでは位置情報を利用できません。'; return; }
    near.disabled = true;
    notice.textContent = '現在地を確認しています…';
    const request = ++generation;
    navigator.geolocation.getCurrentPosition(point => {
      if (request !== generation) return;
      origin = {latitude: point.coords.latitude, longitude: point.coords.longitude};
      notice.textContent = '現在地に近い順です。距離は直線の目安です。もう一度押すと現在地を破棄します。';
      near.disabled = false;
      draw(false);
    }, () => {
      if (request !== generation) return;
      near.disabled = false;
      notice.textContent = '現在地を確認できませんでした。都道府県から探せます。';
    }, { timeout: 10000, maximumAge: 60000 });
  };
  onChange(() => draw(false));
  window.addEventListener('pagehide', clearPosition);
  dayRollover(() => {
    day.min = japanDate();
    if (day.value < day.min) day.value = day.min;
    filter();
  });
  get('loading').hidden = true;
  get('body').hidden = false;
  draw();
  try {
    L = await import('leaflet');
    map = L.map(get('map'), {scrollWheelZoom:false}).setView([36,137],5);
    pins = L.layerGroup().addTo(map);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
    });
    tiles.on('tileerror', () => { get('map-status').textContent = '一部の地図を読み込めません。下の一覧もご利用ください。'; });
    tiles.addTo(map);
    draw();
  } catch {
    get('map').hidden = true;
    get('map-status').textContent = '地図を表示できません。下の一覧からお探しください。';
  }
}
async function load() {
  try {
    const response = await fetch('/places.json');
    if (!response.ok) throw new Error('map');
    await start(await response.json());
  } catch { retry(get('loading'), load); }
}
void load();
