function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function fieldMatchesCity(fieldValue, targetCity) {
  const normalized = normalizeText(fieldValue);
  if (!normalized) return false;
  if (normalized === targetCity) return true;
  // Match prefixes like "ajmer tehsil" or "jaipur municipal corporation"
  if (normalized.startsWith(`${targetCity} `)) return true;
  return false;
}

/**
 * Verify that a Nominatim candidate's structured address matches the requested city/state.
 * Never matches on street/road/neighbourhood names alone.
 */
export function matchesRequestedLocation(candidate, { city = '', state = '' } = {}) {
  const addr = candidate?.address;
  if (!addr || typeof addr !== 'object') return false;

  const targetCity = normalizeText(city);
  if (targetCity) {
    const cityFields = [
      addr.city,
      addr.town,
      addr.village,
      addr.municipality,
      addr.city_district,
      addr.county,
      addr.state_district,
    ];
    const cityMatched = cityFields.some((field) => fieldMatchesCity(field, targetCity));
    if (!cityMatched) return false;
  }

  const targetState = normalizeText(state);
  const candidateState = normalizeText(addr.state);
  if (targetState && candidateState) {
    const stateMatched =
      candidateState === targetState ||
      candidateState.includes(targetState) ||
      targetState.includes(candidateState);
    if (!stateMatched) return false;
  }

  return true;
}

/**
 * Pick the first Nominatim candidate with valid coordinates that matches city/state.
 */
export function selectBestCandidate(results, { city = '', state = '' } = {}) {
  if (!Array.isArray(results) || results.length === 0) return null;

  for (const item of results) {
    const lat = Number(Number(item?.lat).toFixed(5));
    const lng = Number(Number(item?.lon).toFixed(5));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
      continue;
    }
    if ((city || state) && !matchesRequestedLocation(item, { city, state })) {
      continue;
    }
    return {
      lat,
      lng,
      displayName: item.display_name || '',
    };
  }

  return null;
}

/**
 * Geocode an address/city using OpenStreetMap Nominatim with addressdetails=1,
 * multi-candidate city/state verification, and structured query fallbacks.
 * Returns { lat, lng, displayName } or null if no reliable match is found.
 */
export async function geocodeLocation(
  { address = '', industrialArea = '', city = '', state = '' },
  fetchImpl = fetch
) {
  const freeTextQueries = [
    [address, industrialArea, city, state].filter(Boolean).join(', '),
    [industrialArea, city, state].filter(Boolean).join(', '),
    [city, state].filter(Boolean).join(', '),
  ].filter(Boolean);

  const structuredQueries = [];
  if (city.trim()) {
    const streetPart = [address, industrialArea].filter(Boolean).join(', ');
    if (streetPart) {
      structuredQueries.push({
        street: streetPart,
        city: city.trim(),
        ...(state.trim() ? { state: state.trim() } : {}),
      });
    }
    structuredQueries.push({
      city: city.trim(),
      ...(state.trim() ? { state: state.trim() } : {}),
    });
  }

  const queryParamsList = [
    ...freeTextQueries.map((q) => ({ q })),
    ...structuredQueries,
  ];

  for (const countrycodes of ['in', '']) {
    for (const queryParams of queryParamsList) {
      try {
        const params = new URLSearchParams({
          format: 'json',
          addressdetails: '1',
          limit: '5',
          ...(countrycodes ? { countrycodes } : {}),
          ...queryParams,
        });
        const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
        const res = await fetchImpl(url, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) continue;
        const results = await res.json();
        const match = selectBestCandidate(results, { city, state });
        if (match) return match;
      } catch {
        // Try next fallback query
      }
    }
  }

  return null;
}
