import { Link } from 'react-router';
import { Eye, Phone, XCircle } from 'lucide-react';
import {
  REQUESTER_CANCELLABLE_STATUSES,
  REQUEST_STATUS,
  REQUEST_STATUS_LABELS,
  SUPPLIER_NEXT_STATUSES,
} from '../../constants/requestStatus';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';

export default function RequestCard({
  request,
  tab = 'incoming',
  onAction,
  onContact,
  onCancelClick,
}) {
  const nextStatuses = SUPPLIER_NEXT_STATUSES[request.status] || [];
  const canCancel =
    tab === 'outgoing' && REQUESTER_CANCELLABLE_STATUSES.includes(request.status);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="font-mono text-xs font-semibold text-navy-900">{request.id}</span>
          <h3 className="text-sm font-bold text-slate-900">{request.partName}</h3>
          <p className="text-xs text-slate-500">
            {tab === 'incoming'
              ? `From: ${request.requesterName}`
              : `To: ${request.supplierName}`}
          </p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <span>Qty: <strong>{request.quantity}</strong></span>
        <span>Required: {formatDate(request.requiredDate)}</span>
        <StatusBadge status={request.urgency} />
      </div>

      {(request.supplierResponse || request.alternativeSuggestion) && (
        <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
          {request.supplierResponse || request.alternativeSuggestion}
        </p>
      )}

      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
        <Link to={`/requests/${request.id}`}>
          <Button variant="outline" size="sm">
            <Eye className="h-3.5 w-3.5" />
            View
          </Button>
        </Link>

        {tab === 'incoming' && request.status === REQUEST_STATUS.PENDING && (
          <>
            <Button
              variant="success"
              size="sm"
              onClick={() => onAction(request, REQUEST_STATUS.ACCEPTED)}
            >
              Accept
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => onAction(request, REQUEST_STATUS.REJECTED, false)}
            >
              Reject
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onAction(request, REQUEST_STATUS.REJECTED, true)}
            >
              Suggest Alt
            </Button>
          </>
        )}

        {tab === 'incoming' &&
          request.status !== REQUEST_STATUS.PENDING &&
          nextStatuses.length > 0 && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onAction(request, nextStatuses[0])}
            >
              Mark {REQUEST_STATUS_LABELS[nextStatuses[0]]}
            </Button>
          )}

        {tab === 'outgoing' && request.supplierOrgId && (
          <Button variant="secondary" size="sm" onClick={() => onContact(request)}>
            <Phone className="h-3.5 w-3.5" />
            Contact
          </Button>
        )}

        {canCancel && (
          <Button variant="danger" size="sm" onClick={() => onCancelClick(request)}>
            <XCircle className="h-3.5 w-3.5" />
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}
