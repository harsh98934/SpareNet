import { Link, useLocation } from 'react-router';
import { Building2, MapPin, Phone, Send } from 'lucide-react';
import { ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { ROUTES } from '../../constants/routes';
import {
  formatCurrencyINR,
  formatDistance,
  formatRelativeTime,
} from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';

export default function PartCard({ part, onContactSupplier }) {
  const location = useLocation();
  const isOwn = part.isOwnListing;

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden hover:border-slate-300 transition-colors">
      <div>
        <div className="relative h-40 w-full bg-slate-100">
          <img
            src={part.imageUrl}
            alt={part.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <StatusBadge status={part.availability} />
            {isOwn && (
              <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                Your Listing
              </span>
            )}
          </div>
          {part.distanceKm != null && (
            <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-navy-900 shadow-xs">
              {formatDistance(part.distanceKm)}
            </span>
          )}
        </div>

        <div className="p-4 space-y-2.5">
          <div>
            <p className="text-xs font-medium text-navy-800">{part.category}</p>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900 line-clamp-1">
              {part.name}
            </h3>
            <p className="text-xs text-slate-500">
              <span className="font-mono">{part.partNumber}</span> · {part.brand}
            </p>
          </div>

          <div className="flex items-baseline justify-between border-y border-slate-100 py-2">
            <div>
              <span className="text-xs text-slate-500">Unit Price</span>
              <p className="text-base font-bold text-slate-900">
                {formatCurrencyINR(part.price)}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500">In Stock</span>
              <p className="text-sm font-semibold text-slate-800">{part.quantity} units</p>
            </div>
          </div>

          {part.supplier && (
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-medium text-slate-800">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{part.supplier.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-slate-500">
                <span className="flex items-center gap-1 truncate">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {part.supplier.industrialArea}
                </span>
                <span className="shrink-0">
                  {ORGANIZATION_TYPE_LABELS[part.supplier.type] || part.supplier.type}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Updated {formatRelativeTime(part.updatedAt)}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/70 p-3 flex flex-wrap gap-2">
        <Link
          to={`/parts/${part.id}`}
          state={{ fromSearch: location.search }}
          className="flex-1"
        >
          <Button variant="outline" size="sm" className="w-full">
            View Details
          </Button>
        </Link>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onContactSupplier(part.supplier)}
          disabled={!part.supplier}
          title="Contact supplier"
        >
          <Phone className="h-3.5 w-3.5" />
          Contact
        </Button>
        {isOwn ? (
          <Button size="sm" disabled className="w-full" title="You cannot request your own listing">
            Own Listing
          </Button>
        ) : (
          <Link
            to={`${ROUTES.REQUEST_CREATE}?partId=${part.id}`}
            className="w-full"
          >
            <Button size="sm" className="w-full">
              <Send className="h-3.5 w-3.5" />
              Request Part
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
