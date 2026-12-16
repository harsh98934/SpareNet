import { useState } from 'react';
import { Check, Eye, Power, X } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  getAdminOrganizations,
  toggleOrganizationActive,
  updateOrganizationVerification,
} from '../../services/adminService';
import { useFetch } from '../../hooks/useFetch';
import { ORGANIZATION_TYPE_LABELS, VERIFICATION_STATUS } from '../../constants/roles';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import OrganizationCard from '../../components/map/OrganizationCard';

export default function AdminOrganizations() {
  const { data: organizations, loading, error, refetch } = useFetch(
    () => getAdminOrganizations(),
    []
  );
  const [viewOrg, setViewOrg] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const handleVerification = async (org, status) => {
    setBusyId(org.id);
    try {
      await updateOrganizationVerification(org.id, status);
      toast.success(`${org.name} marked as ${status}`);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Verification update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (org) => {
    setBusyId(org.id);
    try {
      await toggleOrganizationActive(org.id, !org.isActive);
      toast.success(`${org.name} ${org.isActive ? 'deactivated' : 'activated'}`);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading organizations..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manage Organizations</h1>
        <p className="mt-1 text-sm text-slate-600">
          Verify new registrations, inspect facility details, and activate or deactivate accounts.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3">Organization</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Area</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(organizations || []).map((org) => (
              <tr key={org.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{org.name}</div>
                  <div className="text-xs text-slate-500">{org.email}</div>
                </td>
                <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                  {ORGANIZATION_TYPE_LABELS[org.type] || org.type}
                </td>
                <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                  {org.industrialArea}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge status={org.verificationStatus} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      org.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {org.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => setViewOrg(org)}>
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Button>
                    {org.verificationStatus !== VERIFICATION_STATUS.VERIFIED && (
                      <Button
                        variant="success"
                        size="sm"
                        disabled={busyId === org.id}
                        onClick={() => handleVerification(org, VERIFICATION_STATUS.VERIFIED)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </Button>
                    )}
                    {org.verificationStatus !== VERIFICATION_STATUS.REJECTED && (
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={busyId === org.id}
                        onClick={() => handleVerification(org, VERIFICATION_STATUS.REJECTED)}
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busyId === org.id}
                      onClick={() => handleToggleActive(org)}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {org.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={Boolean(viewOrg)}
        onClose={() => setViewOrg(null)}
        title="Organization Details"
      >
        <OrganizationCard organization={viewOrg} />
      </Modal>
    </div>
  );
}
