import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ClipboardList, PlusCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { getRequests, updateRequestStatus } from '../../services/requestService';
import { useFetch } from '../../hooks/useFetch';
import {
  INACTIVE_REQUEST_STATUSES,
  REQUEST_STATUS,
  REQUEST_STATUS_LABELS,
} from '../../constants/requestStatus';
import { ROUTES } from '../../constants/routes';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import Select from '../../components/common/Select';
import RequestTable from '../../components/requests/RequestTable';
import RequestCard from '../../components/requests/RequestCard';

const HISTORY_STATUS_OPTIONS = INACTIVE_REQUEST_STATUSES.map((s) => ({
  value: s,
  label: REQUEST_STATUS_LABELS[s],
}));

export default function Requests() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'outgoing' ? 'outgoing' : 'incoming';
  const activeView = searchParams.get('view') === 'history' ? 'history' : 'active';
  const [historyStatusFilter, setHistoryStatusFilter] = useState('');

  const { data: requests, loading, error, refetch } = useFetch(
    () => getRequests({ tab: activeTab, view: activeView }),
    [activeTab, activeView]
  );

  const visibleRequests =
    activeView === 'history' && historyStatusFilter
      ? (requests || []).filter((req) => req.status === historyStatusFilter)
      : requests || [];

  const [actionModal, setActionModal] = useState(null); // { request, nextStatus, suggestAlt }
  const [responseText, setResponseText] = useState('');
  const [altText, setAltText] = useState('');
  const [updating, setUpdating] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [contactTarget, setContactTarget] = useState(null);

  const setTab = (tab) => {
    setHistoryStatusFilter('');
    setSearchParams({ tab, view: activeView }, { replace: true });
  };

  const setView = (view) => {
    setHistoryStatusFilter('');
    setSearchParams({ tab: activeTab, view }, { replace: true });
  };

  const openActionModal = (request, nextStatus, suggestAlt = false) => {
    setActionModal({ request, nextStatus, suggestAlt });
    setResponseText('');
    setAltText('');
  };

  const handleConfirmStatusUpdate = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setUpdating(true);
    try {
      await updateRequestStatus(actionModal.request.id, {
        status: actionModal.nextStatus,
        supplierResponse: responseText.trim(),
        alternativeSuggestion: actionModal.suggestAlt ? altText.trim() : null,
      });
      toast.success(
        `Request ${actionModal.request.id} updated to ${REQUEST_STATUS_LABELS[actionModal.nextStatus]}`
      );
      setActionModal(null);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setUpdating(true);
    try {
      await updateRequestStatus(cancelTarget.id, {
        status: REQUEST_STATUS.CANCELLED,
        supplierResponse: 'Cancelled by requester.',
      });
      toast.success(`Request ${cancelTarget.id} cancelled`);
      setCancelTarget(null);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel request');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Part Requests</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage incoming requests from nearby organizations and track your outgoing requests.
          </p>
        </div>
        <Link to={ROUTES.REQUEST_CREATE}>
          <Button>
            <PlusCircle className="h-4 w-4" />
            New Part Request
          </Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200">
        <div className="flex">
          <button
            type="button"
            onClick={() => setTab('incoming')}
            className={`border-b-2 px-5 py-3 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'incoming'
                ? 'border-navy-900 text-navy-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Incoming Requests
          </button>
          <button
            type="button"
            onClick={() => setTab('outgoing')}
            className={`border-b-2 px-5 py-3 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'outgoing'
                ? 'border-navy-900 text-navy-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Outgoing Requests
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-2 sm:pb-0">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setView('active')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeView === 'active'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setView('history')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeView === 'history'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              History
            </button>
          </div>

          {activeView === 'history' && (
            <div className="w-40">
              <Select
                value={historyStatusFilter}
                onChange={(e) => setHistoryStatusFilter(e.target.value)}
                options={HISTORY_STATUS_OPTIONS}
                placeholder="All History"
              />
            </div>
          )}
        </div>
      </div>

      {loading && <LoadingSpinner label="Loading requests..." />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && visibleRequests.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title={
            activeView === 'history'
              ? `No ${activeTab} request history`
              : `No active ${activeTab} requests`
          }
          description={
            activeView === 'history'
              ? 'Rejected, cancelled, and fulfilled requests will appear here for auditing.'
              : activeTab === 'incoming'
                ? 'Active requests from other organizations for your parts will appear here.'
                : 'Create a new part request when you need an urgent spare component.'
          }
          action={
            activeTab === 'outgoing' && activeView === 'active' ? (
              <Link to={ROUTES.REQUEST_CREATE}>
                <Button>Create Request</Button>
              </Link>
            ) : null
          }
        />
      )}

      {!loading && !error && visibleRequests.length > 0 && (
        <>
          <div className="hidden md:block">
            <RequestTable
              requests={visibleRequests}
              tab={activeTab}
              onAction={openActionModal}
              onContact={setContactTarget}
              onCancelClick={setCancelTarget}
            />
          </div>
          <div className="grid gap-4 md:hidden">
            {visibleRequests.map((req) => (
              <RequestCard
                key={req.id}
                request={req}
                tab={activeTab}
                onAction={openActionModal}
                onContact={setContactTarget}
                onCancelClick={setCancelTarget}
              />
            ))}
          </div>
        </>
      )}

      {/* Supplier status transition modal */}
      <Modal
        isOpen={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={
          actionModal
            ? actionModal.suggestAlt
              ? `Suggest Alternative for ${actionModal.request.id}`
              : `Update ${actionModal.request.id} to ${REQUEST_STATUS_LABELS[actionModal.nextStatus]}`
            : ''
        }
      >
        <form onSubmit={handleConfirmStatusUpdate} className="space-y-4">
          {actionModal?.suggestAlt && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Alternative Part or Supplier Suggestion <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={2}
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="e.g. Equivalent FAG-6205-2RSR available, or try Bharat Industrial Spares..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-800 focus:outline-none"
                required
              />
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Response Note
            </label>
            <textarea
              rows={3}
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Add warehouse pickup notes, dispatch info, or reason..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-800 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setActionModal(null)} disabled={updating}>
              Cancel
            </Button>
            <Button type="submit" loading={updating}>
              Confirm Update
            </Button>
          </div>
        </form>
      </Modal>

      {/* Contact Supplier modal */}
      <Modal
        isOpen={Boolean(contactTarget)}
        onClose={() => setContactTarget(null)}
        title="Supplier Contact Details"
        size="sm"
      >
        {contactTarget && (
          <div className="space-y-2 text-sm text-slate-700">
            <p className="font-bold text-slate-900">{contactTarget.supplierName}</p>
            <p>Area: {contactTarget.supplierArea || '—'}</p>
            <p>Phone: {contactTarget.supplierPhone || '—'}</p>
            <p>Email: {contactTarget.supplierEmail || '—'}</p>
          </div>
        )}
      </Modal>

      {/* Cancel confirmation */}
      <ConfirmationModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={updating}
        title="Cancel Part Request"
        message={`Are you sure you want to cancel request ${cancelTarget?.id} for "${cancelTarget?.partName}"?`}
        confirmText="Yes, Cancel Request"
      />
    </div>
  );
}
