import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Compass, SlidersHorizontal } from 'lucide-react';
import { discoverParts } from '../../services/partService';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import FilterPanel from '../../components/discovery/FilterPanel';
import PartCard from '../../components/discovery/PartCard';
import OrganizationCard from '../../components/map/OrganizationCard';

const FILTER_KEYS = [
  'category',
  'orgType',
  'location',
  'maxDistance',
  'availability',
  'brand',
  'minQty',
  'minPrice',
  'maxPrice',
];

export default function Discover() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [showFilters, setShowFilters] = useState(true);
  const [contactSupplier, setContactSupplier] = useState(null);

  const page = Number(searchParams.get('page')) || 1;
  const filters = FILTER_KEYS.reduce((acc, key) => {
    acc[key] = searchParams.get(key) || '';
    return acc;
  }, {});

  // Keep search param synced with debounced input
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (debouncedSearch.trim()) {
          next.set('search', debouncedSearch.trim());
        } else {
          next.delete('search');
        }
        return next;
      },
      { replace: true }
    );
  }, [debouncedSearch, setSearchParams]);

  const queryParams = {
    search: debouncedSearch,
    ...filters,
    page,
    limit: 12,
  };

  const { data, loading, error, refetch } = useFetch(
    () => discoverParts(queryParams),
    [searchParams.toString()]
  );

  const handleFilterChange = (key, value) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        next.set('page', '1');
        return next;
      },
      { replace: true }
    );
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  const handlePageChange = (nextPage) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('page', String(nextPage));
        return next;
      },
      { replace: true }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Discover Spare Parts</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search verified industrial inventory across nearby factories, dealers, and repair shops.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setShowFilters((p) => !p)}
        >
          <SlidersHorizontal className="h-4 w-4" />
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar
          value={searchInput}
          onChange={(val) => {
            setSearchInput(val);
            if (page !== 1) handlePageChange(1);
          }}
          placeholder="Search by part name, part number, model, or brand..."
        />
      </div>

      {showFilters && (
        <FilterPanel
          filters={filters}
          brands={data?.brands || []}
          locations={data?.locations || []}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />
      )}

      {loading && <LoadingSpinner label="Searching network inventory..." />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && data?.items?.length === 0 && (
        <EmptyState
          icon={Compass}
          title="No matching spare parts found"
          description="Try broadening your search terms, increasing distance radius, or resetting filters."
          action={
            <Button variant="outline" onClick={handleResetFilters}>
              Reset All Filters
            </Button>
          }
        />
      )}

      {!loading && !error && data?.items?.length > 0 && (
        <>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing <strong>{data.items.length}</strong> of <strong>{data.total}</strong> parts
              (sorted nearest first)
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {data.items.map((part) => (
              <PartCard
                key={part.id}
                part={part}
                onContactSupplier={(sup) => setContactSupplier(sup)}
              />
            ))}
          </div>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPageChange={handlePageChange}
          />
        </>
      )}

      <Modal
        isOpen={Boolean(contactSupplier)}
        onClose={() => setContactSupplier(null)}
        title="Supplier Contact Information"
      >
        <OrganizationCard organization={contactSupplier} />
      </Modal>
    </div>
  );
}
