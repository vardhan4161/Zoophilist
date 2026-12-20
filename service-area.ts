// Approximate metro bounds for rejecting distant pins, not an availability guarantee.
export const city = "Hyderabad";
export const bounds = { south: 17.18, north: 17.62, west: 78.20, east: 78.75 };
export function isLocal(lat: number, lng: number) {
  return lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east;
}
