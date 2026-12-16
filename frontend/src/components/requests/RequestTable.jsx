import { Link } from 'react-router';
import { Check, Eye, MessageSquarePlus, Phone, XCircle } from 'lucide-react';
import {
  REQUESTER_CANCELLABLE_STATUSES,
  REQUEST_STATUS,
  REQUEST_STATUS_LABELS,
  SUPPLIER_NEXT_STATUSES,
} from '../../constants/requestStatus';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';

export default function RequestTable({
  requests = [],
  tab = 'incoming',
  onAction,
  onContact,
  onCancelClick,
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <tr>
            <th className="px-4 py-3">ID</th>
            <th className="px-4 py-3">
              {tab === 'incoming' ? 'Requesting Organization' : 'Supplier'}
            </th>
            <th className="px-4 py-3">Part</th>
            <th className="px-4 py-3">Qty</th>
            {tab === 'incoming' ? (
              <th className="px-4 py-3">Urgency</th>
            ) : (
              <th className="px-4 py-3">Supplier Response</th>
            )}
            <th className="px-4 py-3">Required Date</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {requests.map((req) => {
            const nextStatuses = SUPPLIER_NEXT_STATUSES[req.status] || [];
            const canCancel =
              tab === 'outgoing' && REQUESTER_CANCELLABLE_STATUSES.includes(req.status);

            return (
              <tr key={req.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-navy-900 whitespace-nowrap">
                  {req.id}
                </td>
                <td className="px-4 py-3 text-slate-800 max-w-[200px] truncate">
                  {tab === 'incoming' ? req.requesterName : req.supplierName}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{req.partName}</div>
                  {req.partNumber && (
                    <div className="font-mono text-xs text-slate-500">{req.partNumber}</div>
                  )}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                  {req.quantity}
                </td>
                {tab === 'incoming' ? (
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge status={req.urgency} />
                  </td>
                ) : (
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-[220px] truncate">
                    {req.supplierResponse || req.alternativeSuggestion || '—'}
                  </td>
                )}
                <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                  {formatDate(req.requiredDate)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge status={req.status} />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <Link to={`/requests/${req.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </Link>

                    {tab === 'incoming' && req.status === REQUEST_STATUS.PENDING && (
                      <>
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => onAction(req, REQUEST_STATUS.ACCEPTED)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onAction(req, REQUEST_STATUS.REJECTED, false)}
                        >
                          Reject
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onAction(req, REQUEST_STATUS.REJECTED, true)}
                          title="Suggest alternative"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          Suggest Alt
                        </Button>
                      </>
                    )}

                    {tab === 'incoming' &&
                      req.status !== REQUEST_STATUS.PENDING &&
                      nextStatuses.length > 0 && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => onAction(req, nextStatuses[0])}
                        >
                          Mark {REQUEST_STATUS_LABELS[nextStatuses[0]]}
                        </Button>
                      )}

                    {tab === 'outgoing' && req.supplierOrgId && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onContact(req)}
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Contact
                      </Button>
                    )}

                    {canCancel && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => onCancelClick(req)}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
