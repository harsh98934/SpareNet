import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';

export default function RecentList({ title, viewAllTo, items = [], emptyText = 'No records yet.', renderItem }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-1 text-xs font-medium text-navy-800 hover:underline"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">{emptyText}</p>
      ) : (
        <div className="divide-y divide-slate-100">{items.map(renderItem)}</div>
      )}
    </div>
  );
}
