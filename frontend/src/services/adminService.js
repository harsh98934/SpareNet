import apiClient, { USE_MOCK } from './apiClient';
import { getDb, updateDb } from '../mocks/mockDb';
import { ORGANIZATION_TYPES, VERIFICATION_STATUS } from '../constants/roles';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * GET /api/admin/stats
 * Request: none
 * Response: Platform statistics summary
 */
export async function getAdminStats() {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    return {
      totalOrganizations: db.organizations.length,
      factories: db.organizations.filter((o) => o.type === ORGANIZATION_TYPES.FACTORY).length,
      dealers: db.organizations.filter((o) => o.type === ORGANIZATION_TYPES.DEALER).length,
      repairShops: db.organizations.filter((o) => o.type === ORGANIZATION_TYPES.REPAIR_SHOP).length,
      totalListings: db.parts.length,
      totalRequests: db.requests.length,
      pendingVerifications: db.organizations.filter(
        (o) => o.verificationStatus === VERIFICATION_STATUS.PENDING
      ).length,
      openReports: db.reports.filter((r) => r.status === 'OPEN').length,
    };
  }

  const { data } = await apiClient.get('/admin/stats');
  return data;
}

/**
 * GET /api/admin/organizations
 * Request: none
 * Response: Array of Organization objects
 */
export async function getAdminOrganizations() {
  if (USE_MOCK) {
    await delay();
    return getDb().organizations.map(({ password: _pw, ...org }) => org);
  }

  const { data } = await apiClient.get('/admin/organizations');
  return data;
}

/**
 * PATCH /api/admin/organizations/:id/verification
 * Request: { status: 'VERIFIED' | 'REJECTED' }
 * Response: Updated Organization object
 */
export async function updateOrganizationVerification(id, status) {
  if (USE_MOCK) {
    await delay(200);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.organizations.findIndex((o) => o.id === id);
      if (idx === -1) throw new Error('Organization not found.');
      draft.organizations[idx].verificationStatus = status;
      updated = draft.organizations[idx];

      draft.notifications.unshift({
        id: `notif-${Date.now()}`,
        organizationId: id,
        type: 'VERIFICATION_UPDATE',
        title: `Organization Verification ${status === VERIFICATION_STATUS.VERIFIED ? 'Approved' : 'Rejected'}`,
        description:
          status === VERIFICATION_STATUS.VERIFIED
            ? 'Your organization has been verified by SpareLink Admin.'
            : 'Your verification request was declined. Please update your organization details.',
        relatedId: null,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    });
    return updated;
  }

  const { data } = await apiClient.patch(`/admin/organizations/${id}/verification`, { status });
  return data;
}

/**
 * PATCH /api/admin/organizations/:id/active
 * Request: { isActive: boolean }
 * Response: Updated Organization object
 */
export async function toggleOrganizationActive(id, isActive) {
  if (USE_MOCK) {
    await delay(200);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.organizations.findIndex((o) => o.id === id);
      if (idx === -1) throw new Error('Organization not found.');
      draft.organizations[idx].isActive = isActive;
      updated = draft.organizations[idx];
    });
    return updated;
  }

  const { data } = await apiClient.patch(`/admin/organizations/${id}/active`, { isActive });
  return data;
}

/**
 * GET /api/admin/inventory
 * Request: none
 * Response: Array of all parts with organizationName
 */
export async function getAdminInventory() {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    const orgMap = new Map(db.organizations.map((o) => [o.id, o]));
    return db.parts.map((p) => ({
      ...p,
      organizationName: orgMap.get(p.organizationId)?.name || 'Unknown',
    }));
  }

  const { data } = await apiClient.get('/admin/inventory');
  return data;
}

/**
 * DELETE /api/admin/inventory/:id
 * Request: path param id
 * Response: { success: true, id }
 */
export async function removeAdminListing(id) {
  if (USE_MOCK) {
    await delay(200);
    updateDb((draft) => {
      draft.parts = draft.parts.filter((p) => p.id !== id);
      draft.reports.forEach((r) => {
        if (r.partId === id) r.status = 'RESOLVED';
      });
    });
    return { success: true, id };
  }

  const { data } = await apiClient.delete(`/admin/inventory/${id}`);
  return data;
}

/**
 * GET /api/admin/requests
 * Request: none
 * Response: Array of all platform requests
 */
export async function getAdminRequests() {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    const orgMap = new Map(db.organizations.map((o) => [o.id, o]));
    return db.requests.map((r) => ({
      ...r,
      requesterName: orgMap.get(r.requesterOrgId)?.name || 'Unknown',
      supplierName: orgMap.get(r.supplierOrgId)?.name || 'Network Broadcast',
    }));
  }

  const { data } = await apiClient.get('/admin/requests');
  return data;
}

/**
 * GET /api/admin/reports
 * Request: none
 * Response: Array of reported listings
 */
export async function getAdminReports() {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    const orgMap = new Map(db.organizations.map((o) => [o.id, o]));
    return db.reports.map((rep) => ({
      ...rep,
      supplierName: orgMap.get(rep.supplierOrgId)?.name || 'Unknown',
      reporterName: orgMap.get(rep.reportedByOrgId)?.name || 'Unknown',
    }));
  }

  const { data } = await apiClient.get('/admin/reports');
  return data;
}

/**
 * PATCH /api/admin/reports/:id
 * Request: { status: 'RESOLVED' | 'DISMISSED' }
 * Response: Updated Report object
 */
export async function resolveAdminReport(id, status = 'RESOLVED') {
  if (USE_MOCK) {
    await delay(180);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.reports.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error('Report not found.');
      draft.reports[idx].status = status;
      updated = draft.reports[idx];
    });
    return updated;
  }

  const { data } = await apiClient.patch(`/admin/reports/${id}`, { status });
  return data;
}
