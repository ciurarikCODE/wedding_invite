// Explicit extension: also loaded by vite.config.ts (through lib/calendar.ts) under Node's resolver.
import type { Venue } from '../config/wedding.config.ts';

/**
 * Builds a universal Google Maps link (Maps URLs API).
 * On Android and iOS it opens the Google Maps app when installed, otherwise the browser;
 * on desktop it opens maps.google.com. No API key is required.
 * https://developers.google.com/maps/documentation/urls/get-started
 */
export function googleMapsUrl(venue: Venue): string {
  const { maps } = venue;
  if (maps.url) return maps.url;

  const params = new URLSearchParams({ api: '1' });
  if (maps.coordinates) {
    params.set('query', `${maps.coordinates.lat},${maps.coordinates.lng}`);
  } else {
    params.set('query', [venue.name, ...venue.address].join(', '));
  }
  if (maps.placeId) params.set('query_place_id', maps.placeId);

  return `https://www.google.com/maps/search/?${params.toString()}`;
}
