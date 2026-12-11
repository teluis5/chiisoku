import rawVenueLocations from './venue-locations.json';

type CachedLocation = {
  latitude?: number;
  longitude?: number;
  displayName?: string;
  matchedAlias?: string;
  unmatched?: boolean;
};

type LocationDataset = {
  attribution: string;
  license: string;
  locations: Record<string, CachedLocation>;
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
export function getVenueCoordinates(prefecture: string, venueLabel: string) {
  const key = `${prefecture}|${venueLabel}`;
  const cached = dataset.locations[key];
  if (!cached || cached.unmatched || !cached.latitude || !cached.longitude || !cached.displayName) return undefined;

  const expectedName = cached.matchedAlias ?? venueLabel.split(/\s+/, 1)[0];
  const matchedName = cached.displayName.split(/[,;]/, 1)[0];
  const normalizedExpected = normalizePlaceName(expectedName);
  if (normalizedExpected.length < 3 || isGenericLocationName(expectedName)) return undefined;
  if (!normalizePlaceName(matchedName).includes(normalizedExpected)) return undefined;

  return { latitude: cached.latitude, longitude: cached.longitude };
}

export const venueLocationAttribution = dataset.attribution;
