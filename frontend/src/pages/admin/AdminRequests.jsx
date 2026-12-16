import { useState } from 'react';
import { getAdminRequests } from '../../services/adminService';
import { useFetch } from '../../hooks/useFetch';
import { REQUEST_STATUS, REQUEST_STATUS_LABELS } from '../../constants/requestStatus';
import { formatDate } from '../../utils/formatters';
import Select from '../../components/common/Select';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import StatusBadge from '../../components/common/StatusBadge';

const STATUS_OPTIONS = Object.values(REQUEST_STATUS).map((s) => ({
  value: s,
  label: REQUEST_STATUS_LABELS[s],
}));

export default function AdminRequests() {
  const [statusFilter, setStatusFilter] = useState('');
  const { data: requests, loading, error, refetch } = useFetch(() => getAdminRequests(), []);

  const filtered = (requests || []).filter((r) =>
    statusFilter ? r.status === statusFilter : true
  );

  if (loading) return <LoadingSpinner label="Loading platform requests..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Monitor Requests</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time log of all spare-part requests across the SpareLink network.
          </p>
        </div>
        <div className="w-full sm:w-56">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={STATUS_OPTIONS}
            placeholder="All Statuses"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Part</th>
              <th className="px-4 py-3">Requester</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Qty</th>
              <th className="px-4 py-3">Urgency</th>
              <th className="px-4 py-3">Required</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((req) => (
              <tr key={req.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-navy-900">
                  {req.id}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">{req.partName}</td>
                <td className="px-4 py-3 text-slate-700">{req.requesterName}</td>
                <td className="px-4 py-3 text-slate-700">{req.supplierName}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{req.quantity}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={req.urgency} />
                </td>
                <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                  {formatDate(req.requiredDate)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={req.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
