import { useState } from 'react';
import { Link } from 'react-router';
import { Edit2, Eye, Trash2, Check } from 'lucide-react';
import { PART_AVAILABILITY, PART_AVAILABILITY_LABELS } from '../../constants/categories';
import { formatCurrencyINR, formatDate } from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';

export default function InventoryTable({ items = [], onInlineUpdate, onDeleteClick }) {
  const [editingQtyId, setEditingQtyId] = useState(null);
  const [qtyDraft, setQtyDraft] = useState('');

  const startEditQty = (item) => {
    setEditingQtyId(item.id);
    setQtyDraft(String(item.quantity));
  };

  const commitQty = (item) => {
    const parsed = Number(qtyDraft);
    if (!Number.isNaN(parsed) && parsed >= 0 && Number.isInteger(parsed) && parsed !== item.quantity) {
      onInlineUpdate(item.id, { quantity: parsed });
    }
    setEditingQtyId(null);
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <tr>
            <th className="px-4 py-3">Part</th>
            <th className="px-4 py-3">Part Number</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Brand</th>
            <th className="px-4 py-3">Qty</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Availability</th>
            <th className="px-4 py-3">Visibility</th>
            <th className="px-4 py-3">Last Updated</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3 min-w-[200px]">
                  <img
                    src={
                      item.imageUrl ||
                      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="%23e2e8f0"/></svg>'
                    }
                    alt={item.name}
                    className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover bg-slate-100"
                  />
                  <span className="font-medium text-slate-900 line-clamp-2">{item.name}</span>
                </div>
              </td>
              <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                {item.partNumber}
              </td>
              <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{item.category}</td>
              <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{item.brand}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                {editingQtyId === item.id ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      value={qtyDraft}
                      onChange={(e) => setQtyDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && commitQty(item)}
                      className="w-16 rounded border border-navy-700 px-2 py-1 text-xs"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => commitQty(item)}
                      className="rounded bg-navy-900 p-1 text-white hover:bg-navy-800 cursor-pointer"
                      aria-label="Save quantity"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEditQty(item)}
                    title="Click to edit quantity"
                    className="rounded px-2 py-1 font-semibold text-slate-900 hover:bg-slate-100 cursor-pointer"
                  >
                    {item.quantity}
                  </button>
                )}
              </td>
              <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                {formatCurrencyINR(item.price)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <select
                  value={item.availability}
                  onChange={(e) => onInlineUpdate(item.id, { availability: e.target.value })}
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-navy-800 focus:outline-none"
                  aria-label={`Availability for ${item.name}`}
                >
                  {Object.values(PART_AVAILABILITY).map((av) => (
                    <option key={av} value={av}>
                      {PART_AVAILABILITY_LABELS[av]}
                    </option>
                  ))}
                </select>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <StatusBadge status={item.visibility} />
              </td>
              <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                {formatDate(item.updatedAt)}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <Link
                    to={`/parts/${item.id}`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                    title="View details"
                  >
                    <Eye className="h-4 w-4" />
                  </Link>
                  <Link
                    to={`/inventory/edit/${item.id}`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                    title="Edit part"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDeleteClick(item)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    title="Delete part"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
