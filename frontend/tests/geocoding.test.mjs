import test from 'node:test';
import assert from 'node:assert/strict';
import {
  geocodeLocation,
  matchesRequestedLocation,
  selectBestCandidate,
} from '../src/utils/geocoding.js';

test('rejects Ajmer Road, Jaipur when requested city is Ajmer', async () => {
  const jaipurRoadCandidate = {
    lat: '26.8970482',
    lon: '75.7532679',
    display_name: 'Ajmer Road, Vidyut Nagar, Jaipur, Rajasthan, India',
    address: {
      road: 'Ajmer Road',
      suburb: 'Shyam Nagar',
      city: 'Jaipur',
      state: 'Rajasthan',
    },
  };
  const ajmerCandidate = {
    lat: '26.4691000',
    lon: '74.6390000',
    display_name: 'Ajmer, Ajmer Tehsil, Ajmer, Rajasthan, India',
    address: {
      city: 'Ajmer',
      county: 'Ajmer Tehsil',
      state: 'Rajasthan',
    },
  };

  assert.equal(
    matchesRequestedLocation(jaipurRoadCandidate, { city: 'Ajmer', state: 'Rajasthan' }),
    false
  );
  assert.equal(
    matchesRequestedLocation(ajmerCandidate, { city: 'Ajmer', state: 'Rajasthan' }),
    true
  );

  const mockFetch = async (url) => {
    const u = new URL(url);
    const q = u.searchParams.get('q');
    assert.equal(u.searchParams.get('addressdetails'), '1');
    assert.equal(u.searchParams.get('limit'), '5');

    if (q === 'Vaishali Nagar, Ajmer') {
      return { ok: true, json: async () => [jaipurRoadCandidate] };
    }
    if (q === 'Ajmer' || u.searchParams.get('city') === 'Ajmer') {
      return { ok: true, json: async () => [ajmerCandidate] };
    }
    return { ok: true, json: async () => [] };
  };

  const result = await geocodeLocation(
    { address: '3 A friends colony', industrialArea: 'Vaishali Nagar', city: 'Ajmer' },
    mockFetch
  );
  assert.deepEqual(result, {
    lat: 26.4691,
    lng: 74.639,
    displayName: 'Ajmer, Ajmer Tehsil, Ajmer, Rajasthan, India',
  });
});

test('handles different cities dynamically and uses structured fallback', async () => {
  const seenUrls = [];
  const mockFetch = async (url) => {
    seenUrls.push(url);
    const u = new URL(url);
    // Simulate free-text returning empty, structured city query succeeding for Surat
    if (!u.searchParams.get('q') && u.searchParams.get('city') === 'Surat') {
      return {
        ok: true,
        json: async () => [
          {
            lat: '21.1702401',
            lon: '72.8310607',
            display_name: 'Surat, Gujarat, India',
            address: { city: 'Surat', state: 'Gujarat' },
          },
        ],
      };
    }
    return { ok: true, json: async () => [] };
  };

  const result = await geocodeLocation(
    { industrialArea: 'Hazira', city: 'Surat', state: 'Gujarat' },
    mockFetch
  );
  assert.deepEqual(result, {
    lat: 21.17024,
    lng: 72.83106,
    displayName: 'Surat, Gujarat, India',
  });
  assert.ok(seenUrls.some((u) => u.includes('city=Surat')));
});

test('returns null safely when no matching city/state result exists', async () => {
  const mockFetch = async () => ({
    ok: true,
    json: async () => [
      {
        lat: '28.6139',
        lon: '77.2090',
        display_name: 'New Delhi, Delhi, India',
        address: { city: 'New Delhi', state: 'Delhi' },
      },
    ],
  });

  const result = await geocodeLocation(
    { address: 'Unknown Plot', city: 'NonExistentCity', state: 'Rajasthan' },
    mockFetch
  );
  assert.equal(result, null);
});

test('selectBestCandidate rejects (0,0) and mismatched state', () => {
  const res = selectBestCandidate(
    [
      { lat: '0', lon: '0', display_name: 'Null Island', address: { city: 'Aurangabad' } },
      {
        lat: '19.8762',
        lon: '75.3433',
        display_name: 'Aurangabad, Maharashtra, India',
        address: { city: 'Aurangabad', state: 'Maharashtra' },
      },
    ],
    { city: 'Aurangabad', state: 'Bihar' }
  );
  assert.equal(res, null);
});
