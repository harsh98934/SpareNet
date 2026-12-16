import { Link } from 'react-router';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';
import Button from '../common/Button';

const TYPE_ICONS = {
  INCOMING_REQUEST: ClipboardList,
  REQUEST_ACCEPTED: CheckCircle2,
  REQUEST_REJECTED: XCircle,
  AVAILABILITY_CONFIRMED: PackageCheck,
  RESERVATION_CONFIRMED: PackageCheck,
  REQUEST_FULFILLED: CheckCircle2,
  INVENTORY_REMINDER: AlertCircle,
  VERIFICATION_UPDATE: ShieldCheck,
};

export default function NotificationCard({ notification, onMarkRead }) {
  const Icon = TYPE_ICONS[notification.type] || Bell;

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
        notification.isRead
          ? 'border-slate-200 bg-white'
          : 'border-navy-200 bg-navy-50/60 shadow-xs'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
            notification.isRead
              ? 'bg-slate-100 text-slate-600'
              : 'bg-navy-900 text-sky-400'
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">{notification.title}</h3>
            {!notification.isRead && (
              <span className="h-2 w-2 rounded-full bg-orange-600" title="Unread" />
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">{notification.description}</p>
          <p className="mt-1.5 text-xs text-slate-400">{formatDateTime(notification.createdAt)}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {notification.relatedId && notification.relatedId.startsWith('REQ-') && (
          <Link to={`/requests/${notification.relatedId}`}>
            <Button variant="outline" size="sm">
              View Request
            </Button>
          </Link>
        )}
        {!notification.isRead && (
          <Button variant="secondary" size="sm" onClick={() => onMarkRead(notification.id)}>
            <Check className="h-3.5 w-3.5" />
            Mark Read
          </Button>
        )}
      </div>
    </div>
  );
}
