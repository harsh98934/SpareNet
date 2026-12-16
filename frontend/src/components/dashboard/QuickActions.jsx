import { Link } from 'react-router';
import { AlertTriangle, Compass, MapPin, PlusCircle, Upload } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { URGENCY_LEVELS } from '../../constants/urgency';

const ACTIONS = [
  {
    label: 'Add Part',
    to: ROUTES.INVENTORY_ADD,
    icon: PlusCircle,
    style: 'bg-navy-900 text-white hover:bg-navy-800',
  },
  {
    label: 'Upload Inventory',
    to: ROUTES.INVENTORY_UPLOAD,
    icon: Upload,
    style: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50',
  },
  {
    label: 'Discover Parts',
    to: ROUTES.DISCOVER,
    icon: Compass,
    style: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50',
  },
  {
    label: 'Urgent Request',
    to: `${ROUTES.REQUEST_CREATE}?urgency=${URGENCY_LEVELS.CRITICAL}`,
    icon: AlertTriangle,
    style: 'bg-red-600 text-white hover:bg-red-700',
  },
  {
    label: 'Nearby Suppliers',
    to: ROUTES.SUPPLIER_MAP,
    icon: MapPin,
    style: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50',
  },
];

export default function QuickActions() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h3 className="text-sm font-semibold text-slate-900">Quick Actions</h3>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.to}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${action.style}`}
            >
              <Icon className="h-4 w-4" />
              {action.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
