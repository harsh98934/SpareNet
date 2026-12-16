import apiClient, { USE_MOCK, getStoredSession } from './apiClient';
import { getDb, updateDb } from '../mocks/mockDb';
import { PART_VISIBILITY } from '../constants/categories';
import { calculateDistanceKm } from '../utils/distance';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

function enrichPart(part, orgMap, currentUser) {
  const supplier = orgMap.get(part.organizationId);
  const distanceKm =
    currentUser?.lat != null && supplier?.lat != null
      ? calculateDistanceKm(currentUser.lat, currentUser.lng, supplier.lat, supplier.lng)
      : null;

  return {
    ...part,
    supplier: supplier
      ? {
          id: supplier.id,
          name: supplier.name,
          type: supplier.type,
          city: supplier.city,
          industrialArea: supplier.industrialArea,
          address: supplier.address,
          contactPerson: supplier.contactPerson,
          phone: supplier.phone,
          email: supplier.email,
          lat: supplier.lat,
          lng: supplier.lng,
          verificationStatus: supplier.verificationStatus,
        }
      : null,
    distanceKm,
    isOwnListing: currentUser?.id === part.organizationId,
  };
}

/**
 * GET /api/parts/discover
 * Request: query { search, category, orgType, location, maxDistance, availability, brand, minQty, minPrice, maxPrice, page, limit }
 * Response: { items, total, page, totalPages, brands, locations }
 */
export async function discoverParts(filters = {}) {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    const currentUser = getStoredSession()?.user || null;
    const orgMap = new Map(db.organizations.map((o) => [o.id, o]));

    // Private items never appear in discovery
    let items = db.parts
      .filter((p) => p.visibility !== PART_VISIBILITY.PRIVATE)
      .map((p) => enrichPart(p, orgMap, currentUser))
      .filter((p) => p.supplier && p.supplier.id);

    const brands = Array.from(new Set(items.map((p) => p.brand))).sort();
    const locations = Array.from(new Set(items.map((p) => p.supplier.industrialArea))).sort();

    if (filters.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.partNumber.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.model && p.model.toLowerCase().includes(q))
      );
    }

    if (filters.category) {
      items = items.filter((p) => p.category === filters.category);
    }
    if (filters.orgType) {
      items = items.filter((p) => p.supplier?.type === filters.orgType);
    }
    if (filters.location) {
      const loc = filters.location.toLowerCase();
      items = items.filter(
        (p) =>
          p.supplier?.industrialArea.toLowerCase().includes(loc) ||
          p.supplier?.city.toLowerCase().includes(loc)
      );
    }
    if (filters.maxDistance) {
      const maxD = Number(filters.maxDistance);
      items = items.filter((p) => p.distanceKm == null || p.distanceKm <= maxD);
    }
    if (filters.availability) {
      items = items.filter((p) => p.availability === filters.availability);
    }
    if (filters.brand) {
      items = items.filter((p) => p.brand === filters.brand);
    }
    if (filters.minQty) {
      items = items.filter((p) => p.quantity >= Number(filters.minQty));
    }
    if (filters.minPrice) {
      items = items.filter((p) => p.price >= Number(filters.minPrice));
    }
    if (filters.maxPrice) {
      items = items.filter((p) => p.price <= Number(filters.maxPrice));
    }

    // Sort nearest first when distance is available, then newest
    items.sort((a, b) => {
      if (a.distanceKm != null && b.distanceKm != null && a.distanceKm !== b.distanceKm) {
        return a.distanceKm - b.distanceKm;
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    const page = Number(filters.page) || 1;
    const limit = Number(filters.limit) || 12;
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const paged = items.slice((safePage - 1) * limit, safePage * limit);

    return { items: paged, total, page: safePage, totalPages, brands, locations };
  }

  const { data } = await apiClient.get('/parts/discover', { params: filters });
  return data;
}

/**
 * GET /api/parts/:id
 * Request: path param id
 * Response: Enriched Part object with supplier info
 */
export async function getPartDetails(id) {
  if (USE_MOCK) {
    await delay(150);
    const db = getDb();
    const currentUser = getStoredSession()?.user || null;
    const part = db.parts.find((p) => p.id === id);
    if (!part) throw new Error('Part not found.');
    if (part.visibility === PART_VISIBILITY.PRIVATE && part.organizationId !== currentUser?.id) {
      throw new Error('You do not have permission to view this private listing.');
    }
    const orgMap = new Map(db.organizations.map((o) => [o.id, o]));
    return enrichPart(part, orgMap, currentUser);
  }

  const { data } = await apiClient.get(`/parts/${id}`);
  return data;
}

/**
 * POST /api/parts/:id/report
 * Request: { reason, details }
 * Response: Created Report object
 */
export async function reportPartListing(partId, { reason, details }) {
  if (USE_MOCK) {
    await delay(220);
    const db = getDb();
    const currentUser = getStoredSession()?.user;
    const part = db.parts.find((p) => p.id === partId);
    if (!part) throw new Error('Part not found.');

    const newReport = {
      id: `REP-${Date.now().toString().slice(-4)}`,
      partId: part.id,
      partName: part.name,
      partNumber: part.partNumber,
      supplierOrgId: part.organizationId,
      reportedByOrgId: currentUser?.id || 'unknown',
      reason,
      details,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };

    updateDb((draft) => {
      draft.reports.unshift(newReport);
    });
    return newReport;
  }

  const { data } = await apiClient.post(`/parts/${partId}/report`, { reason, details });
  return data;
}
