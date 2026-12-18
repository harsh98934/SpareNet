import { createContext, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { USER_ROLES } from '../constants/roles';
import { getNotifications } from '../services/notificationService';

export const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const isOrgUser = isAuthenticated && user?.role !== USER_ROLES.ADMIN;

  const refreshUnreadCount = useCallback(async () => {
    if (!isOrgUser) {
      setUnreadCount(0);
      return 0;
    }
    try {
      const res = await getNotifications({ filter: 'unread' });
      const count = Number(res?.unreadCount) || 0;
      setUnreadCount(count);
      return count;
    } catch {
      return 0;
    }
  }, [isOrgUser]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount, user?.id]);

  const decrementUnreadCount = useCallback(() => {
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const clearUnreadCount = useCallback(() => {
    setUnreadCount(0);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        setUnreadCount,
        refreshUnreadCount,
        decrementUnreadCount,
        clearUnreadCount,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
