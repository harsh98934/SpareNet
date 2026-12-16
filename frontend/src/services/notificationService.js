import apiClient, { USE_MOCK, getStoredSession } from './apiClient';
import { getDb, updateDb } from '../mocks/mockDb';

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * GET /api/notifications
 * Request: query { filter: 'all' | 'unread' | 'read' }
 * Response: { items, unreadCount }
 */
export async function getNotifications({ filter = 'all' } = {}) {
  if (USE_MOCK) {
    await delay();
    const orgId = getStoredSession()?.user?.id;
    const all = getDb()
      .notifications.filter((n) => n.organizationId === orgId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const unreadCount = all.filter((n) => !n.isRead).length;
    const items =
      filter === 'unread'
        ? all.filter((n) => !n.isRead)
        : filter === 'read'
          ? all.filter((n) => n.isRead)
          : all;

    return { items, unreadCount };
  }

  const { data } = await apiClient.get('/notifications', { params: { filter } });
  return data;
}

/**
 * PATCH /api/notifications/:id/read
 * Request: path param id
 * Response: Updated Notification object
 */
export async function markNotificationRead(id) {
  if (USE_MOCK) {
    await delay(100);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.notifications.findIndex((n) => n.id === id);
      if (idx !== -1) {
        draft.notifications[idx].isRead = true;
        updated = draft.notifications[idx];
      }
    });
    return updated;
  }

  const { data } = await apiClient.patch(`/notifications/${id}/read`);
  return data;
}

/**
 * PATCH /api/notifications/read-all
 * Request: none
 * Response: { success: true }
 */
export async function markAllNotificationsRead() {
  if (USE_MOCK) {
    await delay(150);
    const orgId = getStoredSession()?.user?.id;
    updateDb((draft) => {
      draft.notifications.forEach((n) => {
        if (n.organizationId === orgId) n.isRead = true;
      });
    });
    return { success: true };
  }

  const { data } = await apiClient.patch('/notifications/read-all');
  return data;
}
