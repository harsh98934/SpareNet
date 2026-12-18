import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { useFetch } from '../../hooks/useFetch';
import { useNotifications } from '../../hooks/useNotifications';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import NotificationCard from '../../components/notifications/NotificationCard';

export default function Notifications() {
  const [filter, setFilter] = useState('all');
  const [markingAll, setMarkingAll] = useState(false);

  const { setUnreadCount, decrementUnreadCount, clearUnreadCount } = useNotifications();

  const { data, loading, error, refetch } = useFetch(
    () => getNotifications({ filter }),
    [filter]
  );

  useEffect(() => {
    if (data && typeof data.unreadCount === 'number') {
      setUnreadCount(data.unreadCount);
    }
  }, [data, setUnreadCount]);

  const handleMarkRead = async (id) => {
    const target = data?.items?.find((item) => item.id === id);
    try {
      await markNotificationRead(id);
      if (target && !target.isRead) {
        decrementUnreadCount();
      }
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to update notification');
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      clearUnreadCount();
      toast.success('All notifications marked as read');
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to mark all read');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">
            Stay updated on incoming requests, approvals, reservations, and verification alerts.
          </p>
        </div>
        {data?.unreadCount > 0 && (
          <Button variant="outline" onClick={handleMarkAllRead} loading={markingAll}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read ({data.unreadCount})
          </Button>
        )}
      </div>

      <div className="flex gap-2">
        {[
          { key: 'all', label: 'All' },
          { key: 'unread', label: 'Unread' },
          { key: 'read', label: 'Read' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              filter === item.key
                ? 'bg-navy-900 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && <LoadingSpinner label="Loading notifications..." />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && data?.items?.length === 0 && (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description={
            filter === 'unread'
              ? 'You have read all your notifications.'
              : 'No notifications to display.'
          }
        />
      )}
      {!loading && !error && data?.items?.length > 0 && (
        <div className="space-y-3">
          {data.items.map((notif) => (
            <NotificationCard
              key={notif.id}
              notification={notif}
              onMarkRead={handleMarkRead}
            />
          ))}
        </div>
      )}
    </div>
  );
}
