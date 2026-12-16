import { CheckCircle2, XCircle } from 'lucide-react';

export default function ImportPreviewTable({ rows = [] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <tr>
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Part Number</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Brand</th>
            <th className="px-4 py-3">Quantity</th>
            <th className="px-4 py-3">Price (INR)</th>
            <th className="px-4 py-3">Validation Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr
              key={row.rowNumber}
              className={row.isValid ? 'bg-white' : 'bg-red-50/70'}
            >
              <td className="px-4 py-2.5 text-xs text-slate-500">{row.rowNumber}</td>
              <td className="px-4 py-2.5 font-medium text-slate-900">
                {row.name || <span className="text-xs italic text-red-600">Missing</span>}
              </td>
              <td className="px-4 py-2.5 font-mono text-xs text-slate-700">
                {row.partNumber || <span className="text-xs italic text-red-600">Missing</span>}
              </td>
              <td className="px-4 py-2.5 text-slate-700">
                {row.category || <span className="text-xs italic text-red-600">Missing</span>}
              </td>
              <td className="px-4 py-2.5 text-slate-700">
                {row.brand || <span className="text-xs italic text-red-600">Missing</span>}
              </td>
              <td className="px-4 py-2.5 text-slate-800">{row.quantity ?? '—'}</td>
              <td className="px-4 py-2.5 text-slate-800">{row.price ?? '—'}</td>
              <td className="px-4 py-2.5">
                {row.isValid ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Valid
                  </span>
                ) : (
                  <div className="flex items-start gap-1 text-xs font-medium text-red-700">
                    <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{row.errors.join('; ')}</span>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
