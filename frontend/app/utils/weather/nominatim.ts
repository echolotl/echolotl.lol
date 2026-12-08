const API_URL = "https://nominatim.openstreetmap.org";
const RECENT_PLACES_KEY = "weather:places";
const MAX_RECENT_PLACES = 8;

export type NominatimAddress = {
  [part: string]: string | undefined;
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country?: string;
  country_code?: string;
};

export type NominatimLocationResponse = {
  id: number;
  lat: number;
  lon: number;
  displayName: string;
  address: NominatimAddress;
};

export type NominatimStoredPlace = Omit<
  NominatimLocationResponse,
  "displayName" | "id"
>;

function buildURL(path: string, options: Record<string, string | number>): URL {
  const url = new URL(`${API_URL}/${path}`);
  url.searchParams.set("format", "jsonv2");
  Object.entries(options).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });
  return url;
}

async function tryURL(url: URL): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Nominatim request failed with status ${res.status}`);
  }
  return res.json();
}

function isNominatimResult(data: unknown): data is {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address: NominatimAddress;
} {
  return (
    typeof data === "object" &&
    data !== null &&
    !Array.isArray(data) &&
    "place_id" in data &&
    typeof data.place_id === "number" &&
    "lat" in data &&
    typeof data.lat === "string" &&
    "lon" in data &&
    typeof data.lon === "string" &&
    "display_name" in data &&
    typeof data.display_name === "string" &&
    "address" in data &&
    typeof data.address === "object" &&
    data.address !== null &&
    !Array.isArray(data.address) &&
    Object.values(data.address).every((value) => typeof value === "string")
  );
}

function toLocation(data: unknown): NominatimLocationResponse {
  if (!isNominatimResult(data)) {
    throw new Error("Invalid location response from Nominatim");
  }

  const lat = Number(data.lat);
  const lon = Number(data.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error("Invalid coordinates in Nominatim response");
  }

  return {
    id: data.place_id,
    lat,
    lon,
    displayName: data.display_name,
    address: data.address,
  };
}

export async function search(
  query: string,
): Promise<NominatimLocationResponse[]> {
  const url = buildURL("search", {
    q: query,
    limit: 8,
    addressdetails: 1,
  });
  const data = await tryURL(url);
  if (!Array.isArray(data)) {
    throw new Error("Invalid search response from Nominatim");
  }
  return data.map(toLocation);
}

export async function reverse(
  lat: number,
  lon: number,
): Promise<NominatimLocationResponse> {
  const url = buildURL("reverse", {
    lat,
    lon,
    addressdetails: 1,
  });
  return toLocation(await tryURL(url));
}

export function prettyAddress(address: NominatimAddress): string {
  const firstAvailable = (...parts: (string | undefined)[]) =>
    parts.find((part) => part?.trim())?.trim();
  const locality = firstAvailable(
    address.city,
    address.town,
    address.village,
    address.municipality,
    address.suburb,
    address.neighbourhood,
    address.county,
  );
  const state = firstAvailable(address.state);
  const region =
    locality &&
    state?.toLocaleLowerCase().includes(locality.toLocaleLowerCase())
      ? firstAvailable(address.country)
      : firstAvailable(state, address.country);
  return [locality, region].filter(Boolean).join(", ");
}

export function getRecentPlaces(): NominatimStoredPlace[] {
  const data = localStorage.getItem(RECENT_PLACES_KEY);
  if (!data) return [];
  try {
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function addRecentPlace(place: NominatimLocationResponse) {
  const storedPlace: NominatimStoredPlace = {
    lat: place.lat,
    lon: place.lon,
    address: place.address,
  };
  const recent = getRecentPlaces();
  const existingIndex = recent.findIndex(
    (p) => p.lat === storedPlace.lat && p.lon === storedPlace.lon,
  );
  if (existingIndex !== -1) {
    recent.splice(existingIndex, 1);
  }
  recent.unshift(storedPlace);
  localStorage.setItem(
    RECENT_PLACES_KEY,
    JSON.stringify(recent.slice(0, MAX_RECENT_PLACES)),
  );
}
