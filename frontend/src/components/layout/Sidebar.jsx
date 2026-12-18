import { useEffect } from 'react';
import { NavLink } from 'react-router';
import {
  Bell,
  Building2,
  ClipboardList,
  Cog,
  Compass,
  Flag,
  LayoutDashboard,
  MapPin,
  Package,
  PlusCircle,
  ShieldCheck,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';

const ORG_NAV_ITEMS = [
  { to: ROUTES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
  { to: ROUTES.DISCOVER, label: 'Discover Parts', icon: Compass },
  { to: ROUTES.SUPPLIER_MAP, label: 'Supplier Map', icon: MapPin },
  { to: ROUTES.INVENTORY, label: 'My Inventory', icon: Package },
  { to: ROUTES.INVENTORY_ADD, label: 'Add Part', icon: PlusCircle },
  { to: ROUTES.INVENTORY_UPLOAD, label: 'Bulk Upload', icon: Upload },
  { to: ROUTES.REQUESTS, label: 'Part Requests', icon: ClipboardList },
  { to: ROUTES.NOTIFICATIONS, label: 'Notifications', icon: Bell },
  { to: ROUTES.PROFILE, label: 'Org Profile', icon: Building2 },
];

const ADMIN_NAV_ITEMS = [
  { to: ROUTES.ADMIN_DASHBOARD, label: 'Overview', icon: LayoutDashboard },
  { to: ROUTES.ADMIN_ORGANIZATIONS, label: 'Organizations', icon: UserCheck },
  { to: ROUTES.ADMIN_INVENTORY, label: 'All Listings', icon: Package },
  { to: ROUTES.ADMIN_REQUESTS, label: 'All Requests', icon: ClipboardList },
  { to: ROUTES.ADMIN_REPORTS, label: 'Reported Listings', icon: Flag },
];

export default function Sidebar({ isAdmin = false, isOpen = false, onClose }) {
  const navItems = isAdmin ? ADMIN_NAV_ITEMS : ORG_NAV_ITEMS;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-navy-800 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-800 text-sky-400">
            {isAdmin ? <ShieldCheck className="h-5 w-5" /> : <Cog className="h-5 w-5" />}
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">SpareLink</div>
            <div className="text-[11px] text-slate-400">
              {isAdmin ? 'Admin Portal' : 'Operations Hub'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              end={item.to === ROUTES.INVENTORY || item.to === ROUTES.REQUESTS}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-navy-800 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-navy-900 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-navy-800 px-4 py-3 text-xs text-slate-400">
        Find Nearby. Connect Instantly.
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden h-dvh w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-900/60" onClick={onClose} />
          <aside className="relative z-10 h-full w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
