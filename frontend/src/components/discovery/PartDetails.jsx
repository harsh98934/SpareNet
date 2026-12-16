import { Link } from 'react-router';
import {
  ArrowLeft,
  Building2,
  Flag,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { ROUTES } from '../../constants/routes';
import {
  formatCurrencyINR,
  formatDateTime,
  formatDistance,
} from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';

export default function PartDetails({
  part,
  backTo,
  onContactSupplier,
  onReportClick,
}) {
  const isOwn = part.isOwnListing;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 text-sm font-medium text-navy-900 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Results
        </Link>
        {!isOwn && (
          <Button variant="ghost" size="sm" onClick={onReportClick} className="text-red-600">
            <Flag className="h-4 w-4" />
            Report Listing
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 h-64 sm:h-80">
            <img
              src={part.imageUrl}
              alt={part.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={part.availability} />
              <StatusBadge status={part.visibility} />
              {isOwn && (
                <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-xs font-medium text-white">
                  Your Listing
                </span>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">{part.name}</h1>
            <p className="mt-1 text-sm text-slate-600">
              Part Number: <span className="font-mono font-semibold">{part.partNumber}</span>
            </p>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-surface p-4 sm:grid-cols-2">
            <div>
              <span className="text-xs text-slate-500">Category</span>
              <p className="text-sm font-semibold text-slate-900">{part.category}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Brand / Manufacturer</span>
              <p className="text-sm font-semibold text-slate-900">{part.brand}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Model</span>
              <p className="text-sm font-semibold text-slate-900">{part.model || '—'}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Available Quantity</span>
              <p className="text-sm font-semibold text-slate-900">{part.quantity} units</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Unit Price</span>
              <p className="text-lg font-bold text-navy-900">
                {formatCurrencyINR(part.price)}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Stock Last Updated</span>
              <p className="text-sm font-medium text-slate-700">
                {formatDateTime(part.updatedAt)}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Technical Specifications</h3>
            <p className="mt-1 text-sm text-slate-600">
              {part.specifications || 'No specifications provided.'}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Description</h3>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              {part.description || 'No additional notes.'}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {part.supplier && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Supplier Organization
                  </span>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    {part.supplier.name}
                  </h2>
                  <p className="text-xs font-medium text-navy-800">
                    {ORGANIZATION_TYPE_LABELS[part.supplier.type] || part.supplier.type}
                  </p>
                </div>
                <StatusBadge status={part.supplier.verificationStatus} />
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-600">
                <div className="flex items-start gap-2">
                  <Building2 className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                  <span>Contact: {part.supplier.contactPerson}</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                  <span>
                    {part.supplier.address}, {part.supplier.industrialArea}, {part.supplier.city}
                  </span>
                </div>
                {part.distanceKm != null && (
                  <div className="rounded-lg bg-navy-50 px-3 py-2 text-xs font-semibold text-navy-900">
                    Estimated Distance: {formatDistance(part.distanceKm)} from your facility
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-2">
                {!isOwn ? (
                  <Link to={`${ROUTES.REQUEST_CREATE}?partId=${part.id}`} className="block">
                    <Button className="w-full" size="lg">
                      <Send className="h-4 w-4" />
                      Request This Part
                    </Button>
                  </Link>
                ) : (
                  <Button className="w-full" size="lg" disabled>
                    Your Own Listing
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => onContactSupplier(part.supplier)}
                >
                  <Phone className="h-4 w-4" />
                  Contact Supplier
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
