import { RotateCcw } from 'lucide-react';
import {
  PART_AVAILABILITY,
  PART_AVAILABILITY_LABELS,
  PART_CATEGORIES,
} from '../../constants/categories';
import { ORGANIZATION_TYPES, ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import Select from '../common/Select';
import Input from '../common/Input';
import Button from '../common/Button';

const ORG_TYPE_OPTIONS = Object.values(ORGANIZATION_TYPES).map((v) => ({
  value: v,
  label: ORGANIZATION_TYPE_LABELS[v],
}));

const AVAILABILITY_OPTIONS = Object.values(PART_AVAILABILITY).map((v) => ({
  value: v,
  label: PART_AVAILABILITY_LABELS[v],
}));

const DISTANCE_OPTIONS = [
  { value: '5', label: 'Within 5 km' },
  { value: '15', label: 'Within 15 km' },
  { value: '30', label: 'Within 30 km' },
  { value: '50', label: 'Within 50 km' },
  { value: '100', label: 'Within 100 km' },
];

export default function FilterPanel({
  filters,
  brands = [],
  locations = [],
  onChange,
  onReset,
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Filter Results</h3>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="Category"
          value={filters.category}
          onChange={(e) => onChange('category', e.target.value)}
          options={PART_CATEGORIES}
          placeholder="All Categories"
        />
        <Select
          label="Organization Type"
          value={filters.orgType}
          onChange={(e) => onChange('orgType', e.target.value)}
          options={ORG_TYPE_OPTIONS}
          placeholder="All Organizations"
        />
        <Select
          label="Location / Area"
          value={filters.location}
          onChange={(e) => onChange('location', e.target.value)}
          options={locations}
          placeholder="All Industrial Areas"
        />
        <Select
          label="Distance Radius"
          value={filters.maxDistance}
          onChange={(e) => onChange('maxDistance', e.target.value)}
          options={DISTANCE_OPTIONS}
          placeholder="Any Distance"
        />
        <Select
          label="Availability"
          value={filters.availability}
          onChange={(e) => onChange('availability', e.target.value)}
          options={AVAILABILITY_OPTIONS}
          placeholder="Any Availability"
        />
        <Select
          label="Brand"
          value={filters.brand}
          onChange={(e) => onChange('brand', e.target.value)}
          options={brands}
          placeholder="All Brands"
        />
        <Input
          label="Minimum Quantity"
          type="number"
          min="1"
          value={filters.minQty}
          onChange={(e) => onChange('minQty', e.target.value)}
          placeholder="e.g. 2"
        />
        <div className="grid grid-cols-2 gap-2">
          <Input
            label="Min Price (₹)"
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={(e) => onChange('minPrice', e.target.value)}
            placeholder="0"
          />
          <Input
            label="Max Price (₹)"
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={(e) => onChange('maxPrice', e.target.value)}
            placeholder="Any"
          />
        </div>
      </div>
    </div>
  );
}
