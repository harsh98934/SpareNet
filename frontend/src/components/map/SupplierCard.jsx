import { MapPin, Package } from 'lucide-react';
import { ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { formatDistance } from '../../utils/formatters';
import Button from '../common/Button';

export default function SupplierCard({
  organization,
  isSelected,
  onSelect,
  onViewProfile,
}) {
  return (
    <div
      onClick={() => onSelect(organization)}
      className={`rounded-xl border p-4 transition-colors cursor-pointer ${
        isSelected
          ? 'border-navy-900 bg-navy-50/70 shadow-xs'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-navy-800">
            {ORGANIZATION_TYPE_LABELS[organization.type] || organization.type}
          </span>
          <h3 className="mt-0.5 text-sm font-bold text-slate-900 truncate">
            {organization.name}
          </h3>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-navy-900">
          {organization.distanceKm != null
            ? formatDistance(organization.distanceKm)
            : 'Location unavailable'}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="truncate">
          {organization.industrialArea}, {organization.city}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
          <Package className="h-3.5 w-3.5 text-slate-400" />
          {organization.availablePartsCount} available parts
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onViewProfile(organization);
          }}
        >
          View Profile
        </Button>
      </div>
    </div>
  );
}
