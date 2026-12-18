/**
 * Geocode an address/city using OpenStreetMap Nominatim.
 * Prefers India results first (with countrycodes=in) to avoid ambiguous city names,
 * then falls back to global search. Returns { lat, lng } rounded to 5 decimals, or null.
 */
export async function geocodeLocation({ address = '', industrialArea = '', city = '' }) {
  const queries = [
    [address, industrialArea, city].filter(Boolean).join(', '),
    [industrialArea, city].filter(Boolean).join(', '),
    city.trim(),
  ].filter(Boolean);

  for (const countryParam of ['&countrycodes=in', '']) {
    for (const q of queries) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1${countryParam}&q=${encodeURIComponent(q)}`;
        const res = await fetch(url, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) continue;
        const results = await res.json();
        if (Array.isArray(results) && results.length > 0) {
          const lat = Number(Number(results[0].lat).toFixed(5));
          const lng = Number(Number(results[0].lon).toFixed(5));
          if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
            return { lat, lng };
          }
        }
      } catch {
        // Try next fallback query
      }
    }
  }

  return null;
}
