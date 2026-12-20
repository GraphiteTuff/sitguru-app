// Shared radius and coordinate validation for nationwide Places.
export const PLACE_RADIUS_OPTIONS = [5, 10, 20, 30] as const;
export type PlaceRadius = (typeof PLACE_RADIUS_OPTIONS)[number];
export function parsePlaceRadius(value: unknown): PlaceRadius {
  const parsed = Number(value);
  return PLACE_RADIUS_OPTIONS.find(radius => radius === parsed) ?? 20;
}
export function placeRadiusMeters(value: unknown) {
  return parsePlaceRadius(value) * 1609.344;
}
export function validPlaceCoordinates(latitude: unknown, longitude: unknown) {
  return typeof latitude === "number" && typeof longitude === "number" &&
    Number.isFinite(latitude) && Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}
export function placeDistanceMeters(a: {latitude: number; longitude: number}, b: {latitude: number; longitude: number}) {
  const rad = (n: number) => n * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude), dLng = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export type PlaceToggleFilters = { highlyFriendly: boolean; dogsIndoors: boolean; outdoor: boolean; openNow: boolean };
export function parsePlaceToggleFilters(params: URLSearchParams): PlaceToggleFilters {
  return {
    highlyFriendly: params.get("highlyFriendly") === "true",
    dogsIndoors: params.get("dogsIndoors") === "true",
    outdoor: params.get("outdoor") === "true",
    openNow: params.get("openNow") === "true",
  };
}
export function writePlaceToggleFilters(params: URLSearchParams, toggles: PlaceToggleFilters) {
  for (const [key, value] of Object.entries(toggles)) {
    if (value) params.set(key, "true");
    else params.delete(key);
  }
}
