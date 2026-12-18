import apiClient, { USE_MOCK, getStoredSession, saveStoredSession } from './apiClient';
import { getDb, updateDb } from '../mocks/mockDb';
import { calculateDistanceKm } from '../utils/distance';
import { PART_AVAILABILITY, PART_VISIBILITY } from '../constants/categories';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * GET /api/organizations
 * Request: query { type, search, radiusKm }
 * Response: Array of Organization objects with availablePartsCount & distanceKm
 */
export async function getOrganizations(
  { type = '', search = '', radiusKm = null } = {},
  { signal } = {}
) {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    const currentUser = getStoredSession()?.user || null;

    let orgs = db.organizations
      .filter((o) => o.isActive)
      .map((org) => {
        const availablePartsCount = db.parts.filter(
          (p) =>
            p.organizationId === org.id &&
            p.visibility !== PART_VISIBILITY.PRIVATE &&
            p.availability !== PART_AVAILABILITY.OUT_OF_STOCK
        ).length;

        const distanceKm =
          currentUser?.lat != null && org.lat != null
            ? calculateDistanceKm(currentUser.lat, currentUser.lng, org.lat, org.lng)
            : null;

        const { password: _pw, ...safeOrg } = org;
        return {
          ...safeOrg,
          availablePartsCount,
          distanceKm,
        };
      });

    if (type) {
      orgs = orgs.filter((o) => o.type === type);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      orgs = orgs.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          o.industrialArea.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q)
      );
    }

    if (radiusKm != null) {
      const maxKm = Number(radiusKm);
      orgs = orgs.filter(
        (o) => o.id !== currentUser?.id && o.distanceKm != null && o.distanceKm <= maxKm
      );
    }

    orgs.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    return orgs;
  }

  const params = { type, search };
  if (radiusKm != null) {
    params.radiusKm = radiusKm;
  }
  const { data } = await apiClient.get('/organizations', { params, signal });
  return data;
}

/**
 * GET /api/organizations/dashboard
 * Request: Authenticated organization
 * Response: Dashboard summary { stats, recentAdded, recentUpdated, recentIncoming, recentOutgoing, nearbySuppliers, categoryDistribution, requestActivity }
 */
export async function getOrganizationDashboard() {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    const currentUser = getStoredSession()?.user;
    const orgId = currentUser?.id;
    const orgMap = new Map(db.organizations.map((o) => [o.id, o]));

    const ownParts = db.parts.filter((p) => p.organizationId === orgId);
    const availableParts = ownParts.filter((p) => p.availability === PART_AVAILABILITY.AVAILABLE);

    const incoming = db.requests
      .filter((r) => r.supplierOrgId === orgId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const outgoing = db.requests
      .filter((r) => r.requesterOrgId === orgId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const allOrgRequests = [...incoming, ...outgoing];
    const pendingCount = allOrgRequests.filter((r) =>
      ['PENDING', 'ACCEPTED', 'RESERVED', 'IN_PROGRESS'].includes(r.status)
    ).length;
    const completedCount = allOrgRequests.filter((r) => r.status === 'FULFILLED').length;

    const categoryMap = {};
    ownParts.forEach((p) => {
      categoryMap[p.category] = (categoryMap[p.category] || 0) + 1;
    });
    const categoryDistribution = Object.entries(categoryMap).map(([name, value]) => ({
      name,
      value,
    }));

    const requestActivity = [
      { day: 'Mon', incoming: 2, outgoing: 1 },
      { day: 'Tue', incoming: 1, outgoing: 3 },
      { day: 'Wed', incoming: 3, outgoing: 2 },
      { day: 'Thu', incoming: 2, outgoing: 4 },
      { day: 'Fri', incoming: 4, outgoing: 2 },
      { day: 'Sat', incoming: incoming.length, outgoing: outgoing.length },
    ];

    const nearbySuppliers = db.organizations
      .filter((o) => o.id !== orgId && o.isActive)
      .map((o) => ({
        id: o.id,
        name: o.name,
        type: o.type,
        industrialArea: o.industrialArea,
        distanceKm: calculateDistanceKm(currentUser?.lat, currentUser?.lng, o.lat, o.lng),
        availablePartsCount: db.parts.filter(
          (p) => p.organizationId === o.id && p.visibility !== PART_VISIBILITY.PRIVATE
        ).length,
      }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
      .slice(0, 4);

    return {
      stats: {
        totalInventory: ownParts.length,
        availableParts: availableParts.length,
        incomingRequests: incoming.length,
        outgoingRequests: outgoing.length,
        pendingRequests: pendingCount,
        completedRequests: completedCount,
      },
      recentAdded: [...ownParts]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 4),
      recentUpdated: [...ownParts]
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 4),
      recentIncoming: incoming.slice(0, 4).map((r) => ({
        ...r,
        requesterName: orgMap.get(r.requesterOrgId)?.name || 'Unknown',
      })),
      recentOutgoing: outgoing.slice(0, 4).map((r) => ({
        ...r,
        supplierName: orgMap.get(r.supplierOrgId)?.name || 'Network Broadcast',
      })),
      nearbySuppliers,
      categoryDistribution,
      requestActivity,
    };
  }

  const { data } = await apiClient.get('/organizations/dashboard');
  return data;
}

/**
 * PUT /api/organizations/profile
 * Request: { name, contactPerson, phone, address, city, industrialArea, lat, lng, defaultVisibility }
 * Response: Updated Organization object
 */
export async function updateOrganizationProfile(payload) {
  if (USE_MOCK) {
    await delay(250);
    const session = getStoredSession();
    const orgId = session?.user?.id;
    let updatedOrg = null;

    updateDb((draft) => {
      const idx = draft.organizations.findIndex((o) => o.id === orgId);
      if (idx === -1) throw new Error('Organization profile not found.');
      updatedOrg = {
        ...draft.organizations[idx],
        ...payload,
        lat: Number(payload.lat ?? draft.organizations[idx].lat),
        lng: Number(payload.lng ?? draft.organizations[idx].lng),
      };
      draft.organizations[idx] = updatedOrg;
    });

    const { password: _pw, ...safeUser } = updatedOrg;
    const remember = Boolean(localStorage.getItem('sparelink_auth_session'));
    saveStoredSession({ ...session, user: safeUser }, remember);
    return safeUser;
  }

  const { data } = await apiClient.put('/organizations/profile', payload);
  return data;
}
