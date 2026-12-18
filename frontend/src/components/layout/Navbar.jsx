import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Bell, LogOut, Menu, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getNotifications } from '../../services/notificationService';
import { USER_ROLES } from '../../constants/roles';
import { ROUTES } from '../../constants/routes';
import StatusBadge from '../common/StatusBadge';

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  const isAdmin = user?.role === USER_ROLES.ADMIN;

  useEffect(() => {
    if (isAdmin) return;
    let active = true;
    getNotifications({ filter: 'unread' })
      .then((res) => {
        if (active) setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin, user?.id]);

  const handleLogout = () => {
    logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden sm:flex items-center gap-2.5">
          <span className="text-sm font-semibold text-slate-900 truncate max-w-[260px]">
            {user?.name}
          </span>
          {!isAdmin && user?.verificationStatus && (
            <StatusBadge status={user.verificationStatus} />
          )}
          {isAdmin && (
            <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-xs font-medium text-white">
              Admin Console
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {!isAdmin && (
          <>
            <Link
              to={ROUTES.NOTIFICATIONS}
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
            <Link
              to={ROUTES.PROFILE}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <User className="h-4 w-4 text-slate-500" />
              <span className="hidden md:inline">{user?.contactPerson}</span>
            </Link>
          </>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
