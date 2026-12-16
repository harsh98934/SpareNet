import { useState } from 'react';
import { CheckCircle2, Flag, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  getAdminReports,
  removeAdminListing,
  resolveAdminReport,
} from '../../services/adminService';
import { useFetch } from '../../hooks/useFetch';
import { formatDateTime } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ConfirmationModal from '../../components/common/ConfirmationModal';

export default function AdminReports() {
  const { data: reports, loading, error, refetch } = useFetch(() => getAdminReports(), []);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleResolve = async (id, status) => {
    setBusy(true);
    try {
      await resolveAdminReport(id, status);
      toast.success(`Report marked ${status}`);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to update report');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveListing = async () => {
    if (!removeTarget) return;
    setBusy(true);
    try {
      await removeAdminListing(removeTarget.partId);
      toast.success(`Removed reported listing "${removeTarget.partName}"`);
      setRemoveTarget(null);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to remove listing');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading reported listings..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reported Listings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review flagged spare-part listings, dismiss invalid reports, or remove misleading items.
        </p>
      </div>

      {reports?.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No reported listings"
          description="All listings are currently in good standing."
        />
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-navy-900">
                      {rep.id}
                    </span>
                    <StatusBadge status={rep.status} />
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900">
                    {rep.partName}{' '}
                    <span className="font-mono text-xs font-normal text-slate-500">
                      ({rep.partNumber})
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Supplier: <strong>{rep.supplierName}</strong> · Reported by:{' '}
                    <strong>{rep.reporterName}</strong> · {formatDateTime(rep.createdAt)}
                  </p>
                </div>

                {rep.status === 'OPEN' && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleResolve(rep.id, 'DISMISSED')}
                    >
                      Dismiss
                    </Button>
                    <Button
                      variant="success"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleResolve(rep.id, 'RESOLVED')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Resolved
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={busy}
                      onClick={() => setRemoveTarget(rep)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Listing
                    </Button>
                  </div>
                )}
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-semibold text-slate-800">Reason: {rep.reason}</p>
                <p className="mt-1 text-slate-600">{rep.details}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemoveListing}
        loading={busy}
        title="Remove Reported Listing"
        message={`Remove "${removeTarget?.partName}" from the platform and resolve report ${removeTarget?.id}?`}
        confirmText="Remove Listing"
      />
    </div>
  );
}
