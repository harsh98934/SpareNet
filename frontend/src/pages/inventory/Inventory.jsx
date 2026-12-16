import { useState } from 'react';
import { Link } from 'react-router';
import { Package, PlusCircle, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import { deletePart, getOwnInventory, updatePart } from '../../services/inventoryService';
import { useFetch } from '../../hooks/useFetch';
import { useDebounce } from '../../hooks/useDebounce';
import { PART_CATEGORIES } from '../../constants/categories';
import { ROUTES } from '../../constants/routes';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import InventoryTable from '../../components/inventory/InventoryTable';

export default function Inventory() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { data, loading, error, refetch } = useFetch(
    () =>
      getOwnInventory({
        search: debouncedSearch,
        category,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      }),
    [debouncedSearch, category, sortBy, sortOrder, page]
  );

  const handleInlineUpdate = async (id, patch) => {
    try {
      await updatePart(id, patch);
      toast.success('Inventory updated');
      refetch();
    } catch (err) {
      toast.error(err.message || 'Update failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePart(deleteTarget.id);
      toast.success(`Removed "${deleteTarget.name}"`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to delete item');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Inventory</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your organization&apos;s spare-parts stock, visibility, and availability.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to={ROUTES.INVENTORY_UPLOAD}>
            <Button variant="outline">
              <Upload className="h-4 w-4" />
              Bulk Upload
            </Button>
          </Link>
          <Link to={ROUTES.INVENTORY_ADD}>
            <Button>
              <PlusCircle className="h-4 w-4" />
              Add Part
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search name, part no, brand..."
        />
        <Select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          options={PART_CATEGORIES}
          placeholder="All Categories"
        />
        <Select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
          options={[
            { value: 'updatedAt', label: 'Sort by: Last Updated' },
            { value: 'quantity', label: 'Sort by: Quantity' },
          ]}
          placeholder=""
        />
        <Select
          value={sortOrder}
          onChange={(e) => {
            setSortOrder(e.target.value);
            setPage(1);
          }}
          options={[
            { value: 'desc', label: 'Order: Descending' },
            { value: 'asc', label: 'Order: Ascending' },
          ]}
          placeholder=""
        />
      </div>

      {loading && <LoadingSpinner label="Loading your inventory..." />}
      {!loading && error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && data?.items?.length === 0 && (
        <EmptyState
          icon={Package}
          title="No inventory items found"
          description="Add a spare part manually or bulk import from CSV/Excel."
          action={
            <Link to={ROUTES.INVENTORY_ADD}>
              <Button>
                <PlusCircle className="h-4 w-4" />
                Add Your First Part
              </Button>
            </Link>
          }
        />
      )}
      {!loading && !error && data?.items?.length > 0 && (
        <>
          <InventoryTable
            items={data.items}
            onInlineUpdate={handleInlineUpdate}
            onDeleteClick={setDeleteTarget}
          />
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Inventory Item"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.partNumber})? This action cannot be undone.`}
        confirmText="Delete Part"
      />
    </div>
  );
}
