import { Link } from 'react-router';
import {
  Building2,
  ClipboardList,
  Factory,
  Flag,
  Package,
  ShieldAlert,
  Store,
  Wrench,
} from 'lucide-react';
import { getAdminStats } from '../../services/adminService';
import { useFetch } from '../../hooks/useFetch';
import { ROUTES } from '../../constants/routes';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import StatCard from '../../components/dashboard/StatCard';
import Button from '../../components/common/Button';

export default function AdminDashboard() {
  const { data: stats, loading, error, refetch } = useFetch(() => getAdminStats(), []);

  if (loading) return <LoadingSpinner label="Loading platform administration..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Overview</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor registered organizations, verifications, catalog listings, requests, and reports.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Organizations" value={stats.totalOrganizations} icon={Building2} tone="navy" />
        <StatCard title="Factories" value={stats.factories} icon={Factory} tone="blue" />
        <StatCard title="Dealers / Suppliers" value={stats.dealers} icon={Store} tone="orange" />
        <StatCard title="Repair Shops" value={stats.repairShops} icon={Wrench} tone="green" />
        <StatCard title="Total Listings" value={stats.totalListings} icon={Package} tone="navy" />
        <StatCard title="Total Requests" value={stats.totalRequests} icon={ClipboardList} tone="slate" />
        <StatCard title="Pending Verifications" value={stats.pendingVerifications} icon={ShieldAlert} tone="orange" />
        <StatCard title="Open Reports" value={stats.openReports} icon={Flag} tone="red" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="font-semibold text-slate-900">Organization Verifications</h3>
          <p className="text-xs text-slate-600">
            Approve or reject pending registrations and manage account activation.
          </p>
          <Link to={ROUTES.ADMIN_ORGANIZATIONS} className="block">
            <Button variant="outline" size="sm" className="w-full">
              Manage Organizations
            </Button>
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="font-semibold text-slate-900">Catalog Moderation</h3>
          <p className="text-xs text-slate-600">
            Inspect listings across all organizations and remove misleading entries.
          </p>
          <Link to={ROUTES.ADMIN_INVENTORY} className="block">
            <Button variant="outline" size="sm" className="w-full">
              Review Listings
            </Button>
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="font-semibold text-slate-900">Request Monitoring</h3>
          <p className="text-xs text-slate-600">
            Track network-wide spare-part requests and fulfillment progress.
          </p>
          <Link to={ROUTES.ADMIN_REQUESTS} className="block">
            <Button variant="outline" size="sm" className="w-full">
              Monitor Requests
            </Button>
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="font-semibold text-slate-900">Reported Listings</h3>
          <p className="text-xs text-slate-600">
            Review user-submitted reports and resolve or remove flagged parts.
          </p>
          <Link to={ROUTES.ADMIN_REPORTS} className="block">
            <Button variant="outline" size="sm" className="w-full">
              Review Reports
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
