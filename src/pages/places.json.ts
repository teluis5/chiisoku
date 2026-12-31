import { plannedOutings } from '../data/event-catalog';
import { getStoreGuide } from '../data/store-guides';
import { shopIndex } from '../data/shops';
import { getNavigatorEvents } from '../data/ticket-navigator';
import { shopVisitPlans } from '../data/life-catalog';
import { japanDate } from '../data/event-title';

function mapPlaces() {
  const today = japanDate();
  const stores = new Map(shopVisitPlans(today).map(s => [s.id, s]));
  const events = new Map(getNavigatorEvents(today).map(e => [e.id, e]));
  return plannedOutings.filter(record => (!record.end || record.end >= today) && record.region !== '海外')
    .map(record => {
      const shop = shopIndex.get(record.id);
      const entry = stores.get(record.id);
      const point = shop?.visit ? getStoreGuide(shop).map : undefined;
      const event = events.get(record.id);
      const latitude = point?.lat ?? record.latitude ?? event?.coordinates?.latitude;
      const longitude = point?.lng ?? record.longitude ?? event?.coordinates?.longitude;
      return {
        ...record, latitude, longitude, start: shop?.openedOn ?? record.start, end: shop?.endsOn ?? record.end,
        store: Boolean(shop), visit: entry?.visit, follow: Boolean(entry && !entry.archive),
        admissionPeriods: event?.periods ?? record.admissionPeriods, freeEntryFrom: event?.freeEntryFrom,
      };
    });
}
export type Place = ReturnType<typeof mapPlaces>[number];
export const GET = () => Response.json(mapPlaces());
