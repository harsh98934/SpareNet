import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'react-toastify';
import { getPartDetails } from '../../services/partService';
import { getOrganizations } from '../../services/organizationService';
import { createRequest } from '../../services/requestService';
import { useAuth } from '../../hooks/useAuth';
import { URGENCY_LEVELS } from '../../constants/urgency';
import { ROUTES } from '../../constants/routes';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import RequestForm from '../../components/requests/RequestForm';

export default function CreateRequest() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const partId = searchParams.get('partId');
  const urgencyParam = searchParams.get('urgency');

  const [initialValues, setInitialValues] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const orgs = await getOrganizations();
        const otherOrgs = orgs.filter((o) => o.id !== user?.id);
        let prefill = {
          urgency: urgencyParam || URGENCY_LEVELS.NORMAL,
        };

        if (partId) {
          const part = await getPartDetails(partId);
          prefill = {
            ...prefill,
            partId: part.id,
            partName: part.name,
            partNumber: part.partNumber,
            category: part.category,
            preferredBrand: part.brand,
            specifications: part.specifications,
            supplierOrgId: part.organizationId,
          };
        }

        if (active) {
          setSuppliers(otherOrgs);
          setInitialValues(prefill);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load request defaults');
        if (active) setInitialValues({ urgency: urgencyParam || URGENCY_LEVELS.NORMAL });
      } finally {
        if (active) setLoadingInit(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [partId, urgencyParam, user?.id]);

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      const created = await createRequest(values);
      toast.success(`Request ${created.id} submitted`);
      navigate(`/requests/${created.id}`, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit || !initialValues) {
    return <LoadingSpinner label="Preparing request form..." />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create Part Request</h1>
        <p className="mt-1 text-sm text-slate-600">
          Send an urgent or scheduled spare-part request to a specific supplier or broadcast to the network.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <RequestForm
          initialValues={initialValues}
          suppliers={suppliers}
          onSubmit={handleSubmit}
          onCancel={() => navigate(ROUTES.REQUESTS)}
          loading={submitting}
        />
      </div>
    </div>
  );
}
