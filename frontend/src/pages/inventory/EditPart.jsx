import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'react-toastify';
import { getOwnPartById, updatePart } from '../../services/inventoryService';
import { useFetch } from '../../hooks/useFetch';
import { ROUTES } from '../../constants/routes';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import InventoryForm from '../../components/inventory/InventoryForm';

export default function EditPart() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const { data: part, loading, error, refetch } = useFetch(() => getOwnPartById(id), [id]);

  const handleSubmit = async (values) => {
    setSaving(true);
    try {
      await updatePart(id, values);
      toast.success('Part updated successfully');
      navigate(ROUTES.INVENTORY);
    } catch (err) {
      toast.error(err.message || 'Failed to update part');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading part details..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!part) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Edit Spare Part</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update stock, pricing, specifications, or visibility for {part.partNumber}.
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <InventoryForm
          initialValues={part}
          onSubmit={handleSubmit}
          onCancel={() => navigate(ROUTES.INVENTORY)}
          submitLabel="Save Changes"
          loading={saving}
        />
      </div>
    </div>
  );
}
