import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { createPart } from '../../services/inventoryService';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../constants/routes';
import InventoryForm from '../../components/inventory/InventoryForm';

export default function AddPart() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      await createPart(values);
      toast.success('Spare part added to inventory');
      navigate(ROUTES.INVENTORY);
    } catch (err) {
      toast.error(err.message || 'Failed to add part');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Add Spare Part</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create a new spare-part listing in your organization&apos;s inventory.
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <InventoryForm
          initialValues={{ visibility: user?.defaultVisibility || 'PUBLIC' }}
          onSubmit={handleSubmit}
          onCancel={() => navigate(ROUTES.INVENTORY)}
          submitLabel="Add Part"
          loading={loading}
        />
      </div>
    </div>
  );
}
