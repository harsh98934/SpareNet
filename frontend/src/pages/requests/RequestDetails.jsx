import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { getRequestById, updateRequestStatus } from '../../services/requestService';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../hooks/useAuth';
import {
  REQUESTER_CANCELLABLE_STATUSES,
  REQUEST_STATUS,
  REQUEST_STATUS_LABELS,
  SUPPLIER_NEXT_STATUSES,
} from '../../constants/requestStatus';
import { URGENCY_LABELS } from '../../constants/urgency';
import { ROUTES } from '../../constants/routes';
import { formatDate, formatDateTime } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ConfirmationModal from '../../components/common/ConfirmationModal';

export default function RequestDetails() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data: request, loading, error, refetch } = useFetch(() => getRequestById(id), [id]);

  const [note, setNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  if (loading) return <LoadingSpinner label="Loading request details..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!request) return null;

  const isSupplier = user?.id === request.supplierOrgId;
  const isRequester = user?.id === request.requesterOrgId;
  const supplierNext = isSupplier ? SUPPLIER_NEXT_STATUSES[request.status] || [] : [];
  const canCancel = isRequester && REQUESTER_CANCELLABLE_STATUSES.includes(request.status);

  const handleAdvanceStatus = async (nextStatus) => {
    setUpdating(true);
    try {
      await updateRequestStatus(request.id, {
        status: nextStatus,
        supplierResponse: note.trim() || undefined,
      });
      toast.success(`Request updated to ${REQUEST_STATUS_LABELS[nextStatus]}`);
      setNote('');
      refetch();
    } catch (err) {
      toast.error(err.message || 'Status update failed');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmCancel = async () => {
    setUpdating(true);
    try {
      await updateRequestStatus(request.id, {
        status: REQUEST_STATUS.CANCELLED,
        supplierResponse: 'Cancelled by requester.',
      });
      toast.success('Request cancelled');
      setCancelOpen(false);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={ROUTES.REQUESTS}
          className="inline-flex items-center gap-2 text-sm font-medium text-navy-900 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Requests
        </Link>
        <div className="flex items-center gap-2">
          <StatusBadge status={request.urgency} />
          <StatusBadge status={request.status} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-semibold text-navy-800">
                  {request.id}
                </span>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">{request.partName}</h1>
                {request.partNumber && (
                  <p className="text-sm font-mono text-slate-600">{request.partNumber}</p>
                )}
              </div>
              <div className="text-right text-xs text-slate-500">
                Created {formatDateTime(request.createdAt)}
              </div>
            </div>

            <div className="grid gap-4 rounded-xl border border-slate-200 bg-surface p-4 sm:grid-cols-2 text-sm">
              <div>
                <span className="text-xs text-slate-500">Category</span>
                <p className="font-semibold text-slate-900">{request.category}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Requested Quantity</span>
                <p className="font-semibold text-slate-900">{request.quantity} units</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Preferred Brand</span>
                <p className="font-semibold text-slate-900">{request.preferredBrand || 'Any'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Required By</span>
                <p className="font-semibold text-slate-900">{formatDate(request.requiredDate)}</p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-slate-500">Urgency</span>
                <p className="font-semibold text-slate-900">
                  {URGENCY_LABELS[request.urgency] || request.urgency}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900">Specifications</h3>
              <p className="mt-1 text-sm text-slate-600">
                {request.specifications || 'No specifications provided.'}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900">Description</h3>
              <p className="mt-1 text-sm text-slate-600">
                {request.description || 'No description provided.'}
              </p>
            </div>

            {(request.supplierResponse || request.alternativeSuggestion) && (
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 space-y-1">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-sky-900">
                  Supplier Response
                </h4>
                {request.supplierResponse && (
                  <p className="text-sm text-slate-800">{request.supplierResponse}</p>
                )}
                {request.alternativeSuggestion && (
                  <p className="text-sm font-medium text-navy-900">
                    Suggested Alternative: {request.alternativeSuggestion}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Role-based actions */}
          {(supplierNext.length > 0 || canCancel) && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-base font-semibold text-slate-900">Actions</h3>
              {supplierNext.length > 0 && (
                <div className="space-y-3">
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional response note for this status update..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-800 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2.5">
                    {supplierNext.map((nextSt) => (
                      <Button
                        key={nextSt}
                        variant={nextSt === REQUEST_STATUS.REJECTED ? 'danger' : 'primary'}
                        loading={updating}
                        onClick={() => handleAdvanceStatus(nextSt)}
                      >
                        {nextSt === REQUEST_STATUS.REJECTED ? (
                          <XCircle className="h-4 w-4" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        Mark as {REQUEST_STATUS_LABELS[nextSt]}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {canCancel && (
                <div>
                  <Button variant="danger" onClick={() => setCancelOpen(true)} disabled={updating}>
                    <XCircle className="h-4 w-4" />
                    Cancel Request
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column: Organizations + Status Timeline */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-sm">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Requesting Organization
              </span>
              <p className="mt-1 font-bold text-slate-900">{request.requesterName}</p>
              <p className="text-xs text-slate-500">{request.requesterArea}</p>
              {request.requesterPhone && (
                <p className="mt-1 text-xs text-slate-600">{request.requesterPhone}</p>
              )}
            </div>
            <div className="border-t border-slate-100 pt-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Target Supplier
              </span>
              <p className="mt-1 font-bold text-slate-900">{request.supplierName}</p>
              {request.supplierArea && (
                <p className="text-xs text-slate-500">{request.supplierArea}</p>
              )}
              {request.supplierPhone && (
                <p className="mt-1 text-xs text-slate-600">{request.supplierPhone}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Status Timeline</h3>
            <ol className="relative border-l border-slate-200 ml-2.5 space-y-5">
              {(request.history || []).map((entry, idx) => (
                <li key={`${entry.status}-${idx}`} className="ml-5">
                  <span className="absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-navy-900 text-white">
                    <Clock className="h-3 w-3" />
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={entry.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-700">{entry.note}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {formatDateTime(entry.timestamp)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleConfirmCancel}
        loading={updating}
        title="Cancel Part Request"
        message={`Are you sure you want to cancel request ${request.id}?`}
        confirmText="Cancel Request"
      />
    </div>
  );
}
