import { Link } from 'react-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  PackageCheck,
} from 'lucide-react';
import { getOrganizationDashboard } from '../../services/organizationService';
import { useFetch } from '../../hooks/useFetch';
import { formatCurrencyINR, formatDistance, formatRelativeTime } from '../../utils/formatters';
import { ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { ROUTES } from '../../constants/routes';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import StatusBadge from '../../components/common/StatusBadge';
import StatCard from '../../components/dashboard/StatCard';
import QuickActions from '../../components/dashboard/QuickActions';
import CategoryChart from '../../components/dashboard/CategoryChart';
import RequestActivityChart from '../../components/dashboard/RequestActivityChart';
import RecentList from '../../components/dashboard/RecentList';

export default function Dashboard() {
  const { data, loading, error, refetch } = useFetch(() => getOrganizationDashboard(), []);

  if (loading) return <LoadingSpinner label="Loading organization dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const {
    stats,
    recentAdded,
    recentUpdated,
    recentIncoming,
    recentOutgoing,
    nearbySuppliers,
    categoryDistribution,
    requestActivity,
  } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Operations Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Live overview of your spare-parts inventory, network requests, and nearby suppliers.
        </p>
      </div>

      <QuickActions />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Total Inventory"
          value={stats.totalInventory}
          icon={Package}
          tone="navy"
        />
        <StatCard
          title="Available Parts"
          value={stats.availableParts}
          icon={PackageCheck}
          tone="green"
        />
        <StatCard
          title="Incoming Requests"
          value={stats.incomingRequests}
          icon={ArrowDownLeft}
          tone="blue"
        />
        <StatCard
          title="Outgoing Requests"
          value={stats.outgoingRequests}
          icon={ArrowUpRight}
          tone="slate"
        />
        <StatCard
          title="Pending Active"
          value={stats.pendingRequests}
          icon={Clock}
          tone="orange"
        />
        <StatCard
          title="Completed"
          value={stats.completedRequests}
          icon={CheckCircle2}
          tone="green"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <CategoryChart data={categoryDistribution} />
        <RequestActivityChart data={requestActivity} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <RecentList
          title="Recently Added Inventory"
          viewAllTo={ROUTES.INVENTORY}
          items={recentAdded}
          emptyText="No inventory items added yet."
          renderItem={(part) => (
            <div key={part.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <Link
                  to={`/parts/${part.id}`}
                  className="font-medium text-sm text-slate-900 hover:text-navy-800 truncate block"
                >
                  {part.name}
                </Link>
                <p className="text-xs text-slate-500">
                  {part.partNumber} · {part.category} · Qty {part.quantity}
                </p>
              </div>
              <span className="text-sm font-semibold text-slate-900 shrink-0">
                {formatCurrencyINR(part.price)}
              </span>
            </div>
          )}
        />

        <RecentList
          title="Recently Updated Stock"
          viewAllTo={ROUTES.INVENTORY}
          items={recentUpdated}
          emptyText="No recent stock updates."
          renderItem={(part) => (
            <div key={part.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <Link
                  to={`/inventory/edit/${part.id}`}
                  className="font-medium text-sm text-slate-900 hover:text-navy-800 truncate block"
                >
                  {part.name}
                </Link>
                <p className="text-xs text-slate-500">
                  Updated {formatRelativeTime(part.updatedAt)} · Qty {part.quantity}
                </p>
              </div>
              <StatusBadge status={part.availability} />
            </div>
          )}
        />

        <RecentList
          title="Recent Incoming Requests"
          viewAllTo={`${ROUTES.REQUESTS}?tab=incoming`}
          items={recentIncoming}
          emptyText="No incoming requests."
          renderItem={(req) => (
            <div key={req.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <Link
                  to={`/requests/${req.id}`}
                  className="font-medium text-sm text-slate-900 hover:text-navy-800 truncate block"
                >
                  {req.partName} ({req.quantity}x)
                </Link>
                <p className="text-xs text-slate-500 truncate">From: {req.requesterName}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge status={req.urgency} />
                <StatusBadge status={req.status} />
              </div>
            </div>
          )}
        />

        <RecentList
          title="Recent Outgoing Requests"
          viewAllTo={`${ROUTES.REQUESTS}?tab=outgoing`}
          items={recentOutgoing}
          emptyText="No outgoing requests."
          renderItem={(req) => (
            <div key={req.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <Link
                  to={`/requests/${req.id}`}
                  className="font-medium text-sm text-slate-900 hover:text-navy-800 truncate block"
                >
                  {req.partName} ({req.quantity}x)
                </Link>
                <p className="text-xs text-slate-500 truncate">To: {req.supplierName}</p>
              </div>
              <StatusBadge status={req.status} />
            </div>
          )}
        />
      </div>

      <RecentList
        title="Nearby Suppliers & Partners"
        viewAllTo={ROUTES.SUPPLIER_MAP}
        items={nearbySuppliers}
        emptyText="No nearby suppliers found."
        renderItem={(sup) => (
          <div key={sup.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-100 text-navy-900">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-sm text-slate-900 truncate">{sup.name}</p>
                <p className="text-xs text-slate-500">
                  {ORGANIZATION_TYPE_LABELS[sup.type] || sup.type} · {sup.industrialArea}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="font-medium text-slate-700">{sup.availablePartsCount} parts</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-navy-900">
                {formatDistance(sup.distanceKm)}
              </span>
            </div>
          </div>
        )}
      />
    </div>
  );
}
