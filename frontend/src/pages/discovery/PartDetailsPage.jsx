import { useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { toast } from 'react-toastify';
import { getPartDetails, reportPartListing } from '../../services/partService';
import { useFetch } from '../../hooks/useFetch';
import { ROUTES } from '../../constants/routes';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import PartDetails from '../../components/discovery/PartDetails';
import OrganizationCard from '../../components/map/OrganizationCard';

const REPORT_REASONS = [
  'Incorrect stock availability',
  'Misleading technical specifications',
  'Counterfeit or unverified brand',
  'Pricing discrepancy',
  'Duplicate or spam listing',
];

export default function PartDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const backTo = `${ROUTES.DISCOVER}${location.state?.fromSearch || ''}`;

  const { data: part, loading, error, refetch } = useFetch(() => getPartDetails(id), [id]);

  const [contactOpen, setContactOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReport(true);
    try {
      await reportPartListing(id, { reason, details });
      toast.success('Listing reported to SpareLink Admin for review.');
      setReportOpen(false);
      setDetails('');
    } catch (err) {
      toast.error(err.message || 'Failed to submit report');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading part details..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!part) return null;

  return (
    <>
      <PartDetails
        part={part}
        backTo={backTo}
        onContactSupplier={() => setContactOpen(true)}
        onReportClick={() => setReportOpen(true)}
      />

      <Modal
        isOpen={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Supplier Contact Details"
      >
        <OrganizationCard organization={part.supplier} />
      </Modal>

      <Modal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Misleading Listing"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <Select
            label="Reason for Report"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            options={REPORT_REASONS}
            placeholder=""
            required
          />
          <div>
            <label htmlFor="report-details" className="mb-1.5 block text-sm font-medium text-slate-700">
              Additional Details
            </label>
            <textarea
              id="report-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe what is inaccurate or misleading..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
              required
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setReportOpen(false)} disabled={submittingReport}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={submittingReport}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
