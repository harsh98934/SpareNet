import { useEffect, useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getOrganizations } from '../../services/organizationService';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import { ORGANIZATION_TYPES, ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import Button from '../../components/common/Button';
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

const RADIUS_STEPS = [10, 25, 50, 100, 250, 500];

const RADIUS_OPTIONS = RADIUS_STEPS.map((km) => ({
  value: String(km),
  label: `Within ${km} km`,
}));

export default function SupplierMapPage() {
  const { user } = useAuth();
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [radiusKm, setRadiusKm] = useState(50);
  const debouncedSearch = useDebounce(search, 250);

  const [selectedOrg, setSelectedOrg] = useState(null);
  const [profileOrg, setProfileOrg] = useState(null);

  const { data: organizations, loading, error, refetch } = useFetch(
    (_opts) => getOrganizations({ type, search: debouncedSearch, radiusKm }, _opts),
    [type, debouncedSearch, radiusKm, user?.id, user?.lat, user?.lng]
  );

  const nearbyOrganizations = useMemo(() => {
    const seen = new Set();
    return (organizations || [])
      .filter((org) => {
        if (!org?.id || seen.has(org.id)) return false;
        if (org.id === user?.id) return false;
        if (org.distanceKm == null || org.distanceKm > radiusKm) return false;
        seen.add(org.id);
        return true;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [organizations, radiusKm, user?.id]);

  useEffect(() => {
    if (selectedOrg && !nearbyOrganizations.some((o) => o.id === selectedOrg.id)) {
      setSelectedOrg(null);
    }
  }, [nearbyOrganizations, selectedOrg]);

  const nextRadius = RADIUS_STEPS.find((km) => km > radiusKm) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Supplier &amp; Network Map</h1>
          <p className="mt-1 text-sm text-slate-600">
            Locate nearby factories (F), spare-parts dealers (D), and repair shops (R) within{' '}
            <span className="font-semibold text-navy-900">{radiusKm} km</span> of your facility.
          </p>
        </div>
        {!loading && !error && (
          <span className="text-xs font-medium text-slate-600">
            Showing {nearbyOrganizations.length} nearby{' '}
            {nearbyOrganizations.length === 1 ? 'organization' : 'organizations'} within {radiusKm} km
          </span>
        )}
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4 items-end">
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
        <Select
          label="Expand Search Radius"
          value={String(radiusKm)}
          onChange={(e) => setRadiusKm(Number(e.target.value))}
          options={RADIUS_OPTIONS}
          placeholder=""
        />
        <div className="flex items-center gap-3 text-xs text-slate-600 px-1 pb-2">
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
      {!loading && !error && nearbyOrganizations.length === 0 && (
        <EmptyState
          icon={MapPin}
          title={`No suppliers found within ${radiusKm} km of your location.`}
          description={
            nextRadius
              ? `Expanding the radius to ${nextRadius} km may reveal more suppliers further away.`
              : 'Try clearing your search filters or verifying your facility coordinates in Org Profile.'
          }
          action={
            nextRadius ? (
              <Button onClick={() => setRadiusKm(nextRadius)}>
                Expand to {nextRadius} km
              </Button>
            ) : null
          }
        />
      )}

      {!loading && !error && nearbyOrganizations.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 max-h-[620px] overflow-y-auto pr-1">
            {nearbyOrganizations.map((org) => (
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
              organizations={nearbyOrganizations}
              currentUser={user}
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
