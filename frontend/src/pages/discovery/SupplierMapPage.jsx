import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { getOrganizations } from '../../services/organizationService';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import { ORGANIZATION_TYPES, ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import SupplierMap from '../../components/map/SupplierMap';
import SupplierCard from '../../components/map/SupplierCard';
import OrganizationCard from '../../components/map/OrganizationCard';

const ORG_TYPE_OPTIONS = Object.values(ORGANIZATION_TYPES).map((v) => ({
  value: v,
  label: ORGANIZATION_TYPE_LABELS[v],
}));

export default function SupplierMapPage() {
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const [selectedOrg, setSelectedOrg] = useState(null);
  const [profileOrg, setProfileOrg] = useState(null);

  const { data: organizations, loading, error, refetch } = useFetch(
    () => getOrganizations({ type, search: debouncedSearch }),
    [type, debouncedSearch]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Supplier &amp; Network Map</h1>
        <p className="mt-1 text-sm text-slate-600">
          Locate nearby factories (F), spare-parts dealers (D), and repair shops (R) across industrial zones.
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search industrial area, city, or organization..."
        />
        <Select
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={ORG_TYPE_OPTIONS}
          placeholder="All Organization Types"
        />
        <div className="flex items-center gap-3 text-xs text-slate-600 px-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-navy-900" /> Factory
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-orange-600" /> Dealer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-green-600" /> Repair Shop
          </span>
        </div>
      </div>

      {loading && <LoadingSpinner label="Loading supplier network map..." />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && organizations?.length === 0 && (
        <EmptyState
          icon={MapPin}
          title="No organizations match your filter"
          description="Try clearing the industrial area search or changing the organization type."
        />
      )}

      {!loading && !error && organizations?.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 max-h-[620px] overflow-y-auto pr-1">
            {organizations.map((org) => (
              <SupplierCard
                key={org.id}
                organization={org}
                isSelected={selectedOrg?.id === org.id}
                onSelect={setSelectedOrg}
                onViewProfile={setProfileOrg}
              />
            ))}
          </div>
          <div className="lg:col-span-2">
            <SupplierMap
              organizations={organizations}
              selectedOrg={selectedOrg}
              onSelectOrg={setSelectedOrg}
              onViewProfile={setProfileOrg}
            />
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(profileOrg)}
        onClose={() => setProfileOrg(null)}
        title="Organization Profile"
      >
        <OrganizationCard organization={profileOrg} />
      </Modal>
    </div>
  );
}
