const STATUS_STYLES = {
  // Request statuses
  PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  ACCEPTED: 'bg-blue-100 text-blue-800 border-blue-200',
  REJECTED: 'bg-red-100 text-red-800 border-red-200',
  RESERVED: 'bg-purple-100 text-purple-800 border-purple-200',
  IN_PROGRESS: 'bg-orange-100 text-orange-800 border-orange-200',
  FULFILLED: 'bg-green-100 text-green-800 border-green-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',

  // Availability
  AVAILABLE: 'bg-green-100 text-green-800 border-green-200',
  LOW_STOCK: 'bg-orange-100 text-orange-800 border-orange-200',
  OUT_OF_STOCK: 'bg-red-100 text-red-800 border-red-200',

  // Verification & Report
  VERIFIED: 'bg-green-100 text-green-800 border-green-200',
  OPEN: 'bg-orange-100 text-orange-800 border-orange-200',
  RESOLVED: 'bg-green-100 text-green-800 border-green-200',
  DISMISSED: 'bg-slate-100 text-slate-600 border-slate-200',

  // Urgency
  NORMAL: 'bg-slate-100 text-slate-700 border-slate-200',
  HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
  CRITICAL: 'bg-red-100 text-red-800 border-red-200',

  // Visibility
  PUBLIC: 'bg-sky-100 text-sky-800 border-sky-200',
  NETWORK_ONLY: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  PRIVATE: 'bg-slate-100 text-slate-700 border-slate-200',
};

const LABELS = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  RESERVED: 'Reserved',
  IN_PROGRESS: 'In Progress',
  FULFILLED: 'Fulfilled',
  CANCELLED: 'Cancelled',
  AVAILABLE: 'Available',
  LOW_STOCK: 'Low Stock',
  OUT_OF_STOCK: 'Out of Stock',
  VERIFIED: 'Verified',
  NORMAL: 'Normal',
  HIGH: 'High',
  CRITICAL: 'Critical',
  PUBLIC: 'Public',
  NETWORK_ONLY: 'Network-only',
  PRIVATE: 'Private',
  OPEN: 'Open',
  RESOLVED: 'Resolved',
  DISMISSED: 'Dismissed',
};

export default function StatusBadge({ status, label, className = '' }) {
  const key = String(status || '').toUpperCase();
  const style = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const text = label || LABELS[key] || status;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style} ${className}`}
    >
      {text}
    </span>
  );
}
