import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { MapPin, Package, Save, Search } from 'lucide-react';
import { toast } from 'react-toastify';
import '../../utils/leafletSetup';
import { useAuth } from '../../hooks/useAuth';
import { updateOrganizationProfile } from '../../services/organizationService';
import { ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { PART_VISIBILITY, PART_VISIBILITY_LABELS } from '../../constants/categories';
import { ROUTES } from '../../constants/routes';
import { geocodeLocation } from '../../utils/geocoding';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';

function LocationPicker({ lat, lng, onSelect }) {
  const map = useMap();

  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
    },
  });

  useEffect(() => {
    if (lat != null && lng != null) {
      map.flyTo([lat, lng], Math.max(map.getZoom(), 11), { duration: 0.5 });
    }
  }, [lat, lng, map]);

  return lat != null && lng != null ? <Marker position={[lat, lng]} /> : null;
}

const VISIBILITY_OPTIONS = Object.values(PART_VISIBILITY).map((v) => ({
  value: v,
  label: PART_VISIBILITY_LABELS[v],
}));

export default function Profile() {
  const { user, updateUserState } = useAuth();
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    contactPerson: user?.contactPerson || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
    industrialArea: user?.industrialArea || '',
    lat: user?.lat ?? null,
    lng: user?.lng ?? null,
    defaultVisibility: user?.defaultVisibility || PART_VISIBILITY.PUBLIC,
  });
  const [resolvedLocationLabel, setResolvedLocationLabel] = useState('');

  const handleLocateFromAddress = async () => {
    if (!form.city.trim() && !form.address.trim() && !form.industrialArea.trim()) {
      toast.error('Enter your city or address first.');
      return;
    }
    setLocating(true);
    try {
      const coords = await geocodeLocation({
        address: form.address,
        industrialArea: form.industrialArea,
        city: form.city,
      });
      if (!coords) {
        setResolvedLocationLabel('');
        toast.error(
          'No reliable match found for that city/address. Please click your facility location directly on the map.'
        );
        return;
      }
      setForm((prev) => ({ ...prev, lat: coords.lat, lng: coords.lng }));
      setResolvedLocationLabel(coords.displayName || `${form.city} (${coords.lat}, ${coords.lng})`);
      toast.success(
        coords.displayName
          ? `Located: ${coords.displayName}. Click map to fine-tune, then save.`
          : `Map centered on ${form.city || 'selected location'}. Click map to fine-tune, then save.`
      );
    } finally {
      setLocating(false);
    }
  };

  const LOCATION_FIELDS = new Set(['address', 'city', 'industrialArea']);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(LOCATION_FIELDS.has(name) ? { lat: null, lng: null } : {}),
    }));
    if (LOCATION_FIELDS.has(name)) {
      setResolvedLocationLabel('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    let payload = { ...form };
    if (payload.lat == null || payload.lng == null) {
      const coords = await geocodeLocation({
        address: form.address,
        industrialArea: form.industrialArea,
        city: form.city,
      });
      if (!coords) {
        toast.error(
          'Could not resolve coordinates for the updated address. Please click your facility on the map before saving.'
        );
        return;
      }
      payload = { ...payload, lat: coords.lat, lng: coords.lng };
      setForm(payload);
    }

    if (
      payload.lat == null ||
      payload.lng == null ||
      !Number.isFinite(Number(payload.lat)) ||
      !Number.isFinite(Number(payload.lng)) ||
      (Number(payload.lat) === 0 && Number(payload.lng) === 0)
    ) {
      toast.error('Please select a valid facility location on the map.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateOrganizationProfile(payload);
      updateUserState(updated);
      toast.success('Organization profile updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">Organization Profile</h1>
            {user?.verificationStatus && <StatusBadge status={user.verificationStatus} />}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {ORGANIZATION_TYPE_LABELS[user?.type] || user?.type} · {user?.email}
          </p>
        </div>
        <Link to={ROUTES.INVENTORY}>
          <Button variant="outline">
            <Package className="h-4 w-4" />
            View Own Inventory
          </Button>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Organization Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
          />
          <Input
            label="Organization Type"
            value={ORGANIZATION_TYPE_LABELS[user?.type] || user?.type || ''}
            disabled
          />
          <Input
            label="Contact Person"
            name="contactPerson"
            value={form.contactPerson}
            onChange={handleChange}
            required
          />
          <Input label="Registered Email" value={user?.email || ''} disabled />
          <Input
            label="Phone Number"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            required
          />
          <Select
            label="Default Part Visibility"
            name="defaultVisibility"
            value={form.defaultVisibility}
            onChange={handleChange}
            options={VISIBILITY_OPTIONS}
            placeholder=""
          />
          <Input
            label="Industrial Area / MIDC"
            name="industrialArea"
            value={form.industrialArea}
            onChange={handleChange}
            required
          />
          <Input
            label="City"
            name="city"
            value={form.city}
            onChange={handleChange}
            required
          />
          <div className="sm:col-span-2">
            <Input
              label="Street / Plot Address"
              name="address"
              value={form.address}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <MapPin className="h-4 w-4 text-navy-900" />
              Facility Map Location
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={locating}
                onClick={handleLocateFromAddress}
              >
                <Search className="h-3.5 w-3.5" />
                Locate from City / Address
              </Button>
              <span className="font-mono text-xs text-slate-600">
                {form.lat != null && form.lng != null
                  ? `Lat: ${form.lat}, Lng: ${form.lng}`
                  : 'Location unavailable'}
              </span>
            </div>
          </div>
          <div className="h-64 w-full overflow-hidden rounded-xl border border-slate-300">
            <MapContainer
              center={
                form.lat != null && form.lng != null
                  ? [form.lat, form.lng]
                  : [20.5937, 78.9629]
              }
              zoom={form.lat != null && form.lng != null ? 12 : 5}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LocationPicker
                lat={form.lat}
                lng={form.lng}
                onSelect={(lat, lng) => {
                  setForm((prev) => ({ ...prev, lat, lng }));
                  setResolvedLocationLabel(`Manual pin selected (${lat}, ${lng})`);
                }}
              />
            </MapContainer>
          </div>
          {resolvedLocationLabel && (
            <p className="mt-1.5 text-xs font-medium text-navy-900">
              Resolved location: {resolvedLocationLabel}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            Click on the map to update your facility coordinates.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-4">
          <Button type="submit" loading={saving} size="lg">
            <Save className="h-4 w-4" />
            Save Profile Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
