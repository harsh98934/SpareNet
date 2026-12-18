import { Building2, Mail, MapPin, Package, Phone, User } from 'lucide-react';
import { ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { formatDistance } from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';

export default function OrganizationCard({ organization }) {
  if (!organization) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-navy-800">
            {ORGANIZATION_TYPE_LABELS[organization.type] || organization.type}
          </span>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{organization.name}</h3>
        </div>
        <StatusBadge status={organization.verificationStatus} />
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-surface p-4 text-sm text-slate-700">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 shrink-0 text-slate-400" />
          <span>Contact Person: {organization.contactPerson}</span>
        </div>
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 shrink-0 text-slate-400" />
          <span>{organization.phone}</span>
        </div>
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 shrink-0 text-slate-400" />
          <span>{organization.email}</span>
        </div>
        <div className="flex items-start gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
          <span>
            {organization.address}, {organization.industrialArea}, {organization.city}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
            <Package className="h-4 w-4 text-navy-900" />
            {organization.availablePartsCount ?? 0} available parts listed
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
            <Building2 className="h-3.5 w-3.5" />
            {organization.distanceKm != null
              ? `${formatDistance(organization.distanceKm)} away`
              : 'Location unavailable'}
          </span>
        </div>
      </div>
    </div>
  );
}
