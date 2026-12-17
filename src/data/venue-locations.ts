import rawVenueLocations from './venue-locations.json';

type CachedLocation = {
  latitude?: number;
  longitude?: number;
  displayName?: string;
  matchedAlias?: string;
  source?: string;
  unmatched?: boolean;
};

type LocationDataset = {
  attribution: string;
  license: string;
  locations: Record<string, CachedLocation>;
  aliases?: Record<string, string>;
};

const dataset = rawVenueLocations as LocationDataset;

function normalizePlaceName(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('ja-JP').replace(/mio/g, 'ミオ').replace(/[\s・,;，、]/g, '');
}

function isGenericLocationName(value: string): boolean {
  if (value.includes('エリア') || value.includes('など')) return true;
  const facilityMarkers = ['モール', '百貨店', 'PARCO', 'パルコ', '店', 'センター', 'ショッピング'];
  const isCityName = value.endsWith('市') && !facilityMarkers.some((marker) => value.toLocaleLowerCase('ja-JP').includes(marker.toLocaleLowerCase('ja-JP')));
  return normalizePlaceName(value).length < 3 || isCityName;
}

/** Return coordinates only when OSM's returned place name matches the venue label. */
export function getVenueCoordinates(prefecture: string, venueLabel: string, { includeAddressPoints = false } = {}) {
  const key = `${prefecture}|${venueLabel}`;
  const canonical = dataset.aliases?.[key] ?? key;
  const separator = canonical.indexOf('|');
  if (canonical.slice(0, separator) !== prefecture) return undefined;
  const place = canonical.slice(separator + 1);
  const cached = dataset.locations[canonical];
  // Keep address-search points on pages that include the GSI credit.
  if (!includeAddressPoints && cached?.source === '地理院地図（住所検索）') return undefined;
  if (!cached || cached.unmatched || !cached.latitude || !cached.longitude || !cached.displayName) return undefined;

  const expectedName = cached.matchedAlias ?? place.split(/\s+/, 1)[0];
  const matchedName = cached.displayName.split(/[,;]/, 1)[0];
  const normalizedExpected = normalizePlaceName(expectedName);
  if (normalizedExpected.length < 3 || isGenericLocationName(expectedName)) return undefined;
  if (!normalizePlaceName(matchedName).includes(normalizedExpected)) return undefined;

  return { latitude: cached.latitude, longitude: cached.longitude };
}

export const venueLocationAttribution = dataset.attribution;
