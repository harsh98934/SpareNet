import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { getAdminInventory, removeAdminListing } from '../../services/adminService';
import { useFetch } from '../../hooks/useFetch';
import { formatCurrencyINR } from '../../utils/formatters';
import SearchBar from '../../components/common/SearchBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ConfirmationModal from '../../components/common/ConfirmationModal';

export default function AdminInventory() {
  const [search, setSearch] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const { data: parts, loading, error, refetch } = useFetch(() => getAdminInventory(), []);

  const filtered = (parts || []).filter((p) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.partNumber.toLowerCase().includes(q) ||
      p.organizationName.toLowerCase().includes(q)
    );
  });

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await removeAdminListing(removeTarget.id);
      toast.success(`Removed listing "${removeTarget.name}"`);
      setRemoveTarget(null);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to remove listing');
    } finally {
      setRemoving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading all platform listings..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">All Platform Listings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Audit spare-part listings across all organizations and remove misleading entries.
          </p>
        </div>
        <div className="w-full sm:w-80">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Filter by part, SKU, or organization..."
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3">Part</th>
              <th className="px-4 py-3">Organization</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Qty</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Visibility</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((part) => (
              <tr key={part.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{part.name}</div>
                  <div className="font-mono text-xs text-slate-500">{part.partNumber}</div>
                </td>
                <td className="px-4 py-3 text-slate-700">{part.organizationName}</td>
                <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{part.category}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{part.quantity}</td>
                <td className="px-4 py-3 text-slate-900 whitespace-nowrap">
                  {formatCurrencyINR(part.price)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge status={part.visibility} />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setRemoveTarget(part)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmationModal
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
        loading={removing}
        title="Remove Listing"
        message={`Remove "${removeTarget?.name}" (${removeTarget?.partNumber}) from ${removeTarget?.organizationName}?`}
        confirmText="Remove Listing"
      />
    </div>
  );
}
