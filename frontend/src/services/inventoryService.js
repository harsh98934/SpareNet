import apiClient, { USE_MOCK, getStoredSession } from './apiClient';
import { computePartAvailability, getDb, updateDb } from '../mocks/mockDb';
import { PART_VISIBILITY } from '../constants/categories';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

function getCurrentOrgId() {
  return getStoredSession()?.user?.id;
}

/**
 * GET /api/inventory
 * Request: query { search, category, sortBy, sortOrder, page, limit }
 * Response: { items, total, page, totalPages }
 */
export async function getOwnInventory({
  search = '',
  category = '',
  sortBy = 'updatedAt',
  sortOrder = 'desc',
  page = 1,
  limit = 10,
} = {}) {
  if (USE_MOCK) {
    await delay();
    const orgId = getCurrentOrgId();
    const db = getDb();
    let items = db.parts.filter((p) => p.organizationId === orgId);

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.partNumber.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.model && p.model.toLowerCase().includes(q))
      );
    }

    if (category) {
      items = items.filter((p) => p.category === category);
    }

    items.sort((a, b) => {
      const dir = sortOrder === 'asc' ? 1 : -1;
      if (sortBy === 'quantity') return (a.quantity - b.quantity) * dir;
      if (sortBy === 'price') return (a.price - b.price) * dir;
      return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * dir;
    });

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const paged = items.slice((safePage - 1) * limit, safePage * limit);

    return { items: paged, total, page: safePage, totalPages };
  }

  const { data } = await apiClient.get('/inventory', {
    params: { search, category, sortBy, sortOrder, page, limit },
  });
  return data;
}

/**
 * GET /api/inventory/:id
 * Request: path param id
 * Response: Part object
 */
export async function getOwnPartById(id) {
  if (USE_MOCK) {
    await delay(150);
    const orgId = getCurrentOrgId();
    const part = getDb().parts.find((p) => p.id === id && p.organizationId === orgId);
    if (!part) throw new Error('Inventory item not found.');
    return part;
  }

  const { data } = await apiClient.get(`/inventory/${id}`);
  return data;
}

/**
 * POST /api/inventory
 * Request: Part payload (multipart/form-data when image File is present, or JSON)
 * Response: Created Part object
 */
export async function createPart(payload) {
  if (USE_MOCK) {
    await delay(250);
    const orgId = getCurrentOrgId();
    const now = new Date().toISOString();
    const qty = Number(payload.quantity) || 0;
    const newPart = {
      id: `part-${Date.now()}`,
      name: payload.name.trim(),
      partNumber: payload.partNumber.trim(),
      category: payload.category,
      brand: payload.brand.trim(),
      model: payload.model?.trim() || '',
      specifications: payload.specifications?.trim() || '',
      quantity: qty,
      price: Number(payload.price) || 0,
      availability: payload.availability || computePartAvailability(qty),
      visibility: payload.visibility || PART_VISIBILITY.PUBLIC,
      description: payload.description?.trim() || '',
      imageUrl: payload.imageUrl || '',
      organizationId: orgId,
      createdAt: now,
      updatedAt: now,
    };

    updateDb((draft) => {
      draft.parts.unshift(newPart);
    });
    return newPart;
  }

  const formData = new FormData();
  const hasImageFile = typeof File !== 'undefined' && payload.imageFile instanceof File;
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === 'imageUrl' && hasImageFile) return;
    if (key === 'availability' && value === '') return;
    formData.append(key, value);
  });
  const { data } = await apiClient.post('/inventory', formData);
  return data;
}

/**
 * PUT /api/inventory/:id
 * Request: Part update payload
 * Response: Updated Part object
 */
export async function updatePart(id, payload) {
  if (USE_MOCK) {
    await delay(200);
    const orgId = getCurrentOrgId();
    let updatedPart = null;

    updateDb((draft) => {
      const idx = draft.parts.findIndex((p) => p.id === id && p.organizationId === orgId);
      if (idx === -1) throw new Error('Inventory item not found.');
      const existing = draft.parts[idx];
      const nextQty = payload.quantity !== undefined ? Number(payload.quantity) : existing.quantity;
      updatedPart = {
        ...existing,
        ...payload,
        quantity: nextQty,
        price: payload.price !== undefined ? Number(payload.price) : existing.price,
        availability: payload.availability || computePartAvailability(nextQty),
        updatedAt: new Date().toISOString(),
      };
      draft.parts[idx] = updatedPart;
    });

    return updatedPart;
  }

  const { data } = await apiClient.put(`/inventory/${id}`, payload);
  return data;
}

/**
 * DELETE /api/inventory/:id
 * Request: path param id
 * Response: { success: true, id }
 */
export async function deletePart(id) {
  if (USE_MOCK) {
    await delay(200);
    const orgId = getCurrentOrgId();
    updateDb((draft) => {
      draft.parts = draft.parts.filter((p) => !(p.id === id && p.organizationId === orgId));
    });
    return { success: true, id };
  }

  const { data } = await apiClient.delete(`/inventory/${id}`);
  return data;
}

/**
 * POST /api/inventory/upload
 * Request: multipart/form-data with file (API mode) or parsed valid rows (mock mode)
 * Response: { importedCount, failedCount, items }
 */
export async function bulkUploadInventory({ file, validRows = [] }) {
  if (USE_MOCK) {
    await delay(400);
    const orgId = getCurrentOrgId();
    const now = new Date().toISOString();

    const created = validRows.map((row, idx) => {
      const qty = Number(row.quantity) || 0;
      return {
        id: `part-${Date.now()}-${idx}`,
        name: row.name,
        partNumber: row.partNumber,
        category: row.category,
        brand: row.brand,
        model: row.model || '',
        specifications: row.specifications || '',
        quantity: qty,
        price: Number(row.price) || 0,
        availability: computePartAvailability(qty),
        visibility: row.visibility || PART_VISIBILITY.PUBLIC,
        description: row.description || `${row.name} (${row.brand})`,
        imageUrl: '',
        organizationId: orgId,
        createdAt: now,
        updatedAt: now,
      };
    });

    updateDb((draft) => {
      draft.parts.unshift(...created);
    });

    return {
      importedCount: created.length,
      failedCount: 0,
      items: created,
    };
  }

  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post('/inventory/upload', formData);
  return data;
}
