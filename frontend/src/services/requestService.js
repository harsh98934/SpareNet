import apiClient, { USE_MOCK, getStoredSession } from './apiClient';
import { getDb, updateDb } from '../mocks/mockDb';
import {
  ACTIVE_REQUEST_STATUSES,
  INACTIVE_REQUEST_STATUSES,
  REQUESTER_CANCELLABLE_STATUSES,
  REQUEST_STATUS,
  SUPPLIER_NEXT_STATUSES,
} from '../constants/requestStatus';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

function enrichRequest(req, orgMap) {
  const requester = orgMap.get(req.requesterOrgId);
  const supplier = req.supplierOrgId ? orgMap.get(req.supplierOrgId) : null;
  return {
    ...req,
    requesterName: requester?.name || 'Unknown Organization',
    requesterPhone: requester?.phone || '',
    requesterEmail: requester?.email || '',
    requesterArea: requester?.industrialArea || '',
    supplierName: supplier?.name || 'Network Broadcast',
    supplierPhone: supplier?.phone || '',
    supplierEmail: supplier?.email || '',
    supplierArea: supplier?.industrialArea || '',
  };
}

/**
 * GET /api/requests
 * Request: query { tab: 'incoming' | 'outgoing', view: 'active' | 'history' | 'all' }
 * Response: Array of Request objects
 */
export async function getRequests({ tab = 'incoming', view = 'active' } = {}) {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    const orgId = getStoredSession()?.user?.id;
    const orgMap = new Map(db.organizations.map((o) => [o.id, o]));

    const filtered = db.requests.filter((r) => {
      const matchesTab = tab === 'incoming' ? r.supplierOrgId === orgId : r.requesterOrgId === orgId;
      if (!matchesTab) return false;
      if (view === 'active') return ACTIVE_REQUEST_STATUSES.includes(r.status);
      if (view === 'history') return INACTIVE_REQUEST_STATUSES.includes(r.status);
      return true;
    });

    return filtered
      .map((r) => enrichRequest(r, orgMap))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const { data } = await apiClient.get('/requests', { params: { tab, view } });
  return data;
}

/**
 * GET /api/requests/:id
 * Request: path param id
 * Response: Enriched Request object
 */
export async function getRequestById(id) {
  if (USE_MOCK) {
    await delay(150);
    const db = getDb();
    const req = db.requests.find((r) => r.id === id);
    if (!req) throw new Error('Request not found.');
    const orgMap = new Map(db.organizations.map((o) => [o.id, o]));
    return enrichRequest(req, orgMap);
  }

  const { data } = await apiClient.get(`/requests/${id}`);
  return data;
}

/**
 * POST /api/requests
 * Request: { partId, partName, partNumber, category, quantity, preferredBrand, specifications, urgency, requiredDate, description, supplierOrgId }
 * Response: Created Request object
 */
export async function createRequest(payload) {
  if (USE_MOCK) {
    await delay(250);
    const currentUser = getStoredSession()?.user;
    const now = new Date().toISOString();
    const newId = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;

    const newReq = {
      id: newId,
      partId: payload.partId || null,
      partName: payload.partName.trim(),
      partNumber: payload.partNumber?.trim() || '',
      category: payload.category,
      quantity: Number(payload.quantity) || 1,
      preferredBrand: payload.preferredBrand?.trim() || '',
      specifications: payload.specifications?.trim() || '',
      urgency: payload.urgency,
      requiredDate: payload.requiredDate,
      description: payload.description?.trim() || '',
      requesterOrgId: currentUser.id,
      supplierOrgId: payload.supplierOrgId || null,
      status: REQUEST_STATUS.PENDING,
      supplierResponse: '',
      alternativeSuggestion: null,
      createdAt: now,
      updatedAt: now,
      history: [
        {
          status: REQUEST_STATUS.PENDING,
          timestamp: now,
          note: `Request submitted by ${currentUser.name}.`,
        },
      ],
    };

    updateDb((draft) => {
      draft.requests.unshift(newReq);
      if (newReq.supplierOrgId) {
        draft.notifications.unshift({
          id: `notif-${Date.now()}`,
          organizationId: newReq.supplierOrgId,
          type: 'INCOMING_REQUEST',
          title: `New ${newReq.urgency} Request (${newReq.id})`,
          description: `${currentUser.name} requested ${newReq.quantity}x ${newReq.partName}.`,
          relatedId: newReq.id,
          isRead: false,
          createdAt: now,
        });
      }
    });

    const orgMap = new Map(getDb().organizations.map((o) => [o.id, o]));
    return enrichRequest(newReq, orgMap);
  }

  const { data } = await apiClient.post('/requests', payload);
  return data;
}

/**
 * PATCH /api/requests/:id/status
 * Request: { status, supplierResponse, alternativeSuggestion }
 * Response: Updated Request object
 */
export async function updateRequestStatus(id, { status, supplierResponse, alternativeSuggestion }) {
  if (USE_MOCK) {
    await delay(220);
    const currentUser = getStoredSession()?.user;
    const now = new Date().toISOString();
    let updated = null;

    updateDb((draft) => {
      const idx = draft.requests.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error('Request not found.');
      const req = draft.requests[idx];

      if (status === REQUEST_STATUS.CANCELLED) {
        if (req.requesterOrgId !== currentUser.id) {
          throw new Error('Only the requesting organization can cancel this request.');
        }
        if (!REQUESTER_CANCELLABLE_STATUSES.includes(req.status)) {
          throw new Error(`Cannot cancel a request in ${req.status} state.`);
        }
      } else {
        if (req.supplierOrgId !== currentUser.id) {
          throw new Error('Only the supplier organization can advance this request status.');
        }
        const allowed = SUPPLIER_NEXT_STATUSES[req.status] || [];
        if (!allowed.includes(status)) {
          throw new Error(`Invalid status transition from ${req.status} to ${status}.`);
        }
      }

      updated = {
        ...req,
        status,
        supplierResponse: supplierResponse !== undefined ? supplierResponse : req.supplierResponse,
        alternativeSuggestion:
          alternativeSuggestion !== undefined ? alternativeSuggestion : req.alternativeSuggestion,
        updatedAt: now,
        history: [
          ...(req.history || []),
          {
            status,
            timestamp: now,
            note:
              supplierResponse ||
              alternativeSuggestion ||
              `Status updated to ${status} by ${currentUser.name}.`,
          },
        ],
      };

      draft.requests[idx] = updated;

      const targetOrgId =
        status === REQUEST_STATUS.CANCELLED ? req.supplierOrgId : req.requesterOrgId;
      if (targetOrgId) {
        draft.notifications.unshift({
          id: `notif-${Date.now()}`,
          organizationId: targetOrgId,
          type: `REQUEST_${status}`,
          title: `Request ${req.id} marked ${status.replace('_', ' ')}`,
          description: `${req.partName} (${req.quantity} units): ${
            supplierResponse || alternativeSuggestion || `Status changed to ${status}.`
          }`,
          relatedId: req.id,
          isRead: false,
          createdAt: now,
        });
      }
    });

    const orgMap = new Map(getDb().organizations.map((o) => [o.id, o]));
    return enrichRequest(updated, orgMap);
  }

  const { data } = await apiClient.patch(`/requests/${id}/status`, {
    status,
    supplierResponse,
    alternativeSuggestion,
  });
  return data;
}
