import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Eye, EyeOff, MapPin, Search, UserPlus } from 'lucide-react';
import { toast } from 'react-toastify';
import '../../utils/leafletSetup';
import { useAuth } from '../../hooks/useAuth';
import { ORGANIZATION_TYPES, ORGANIZATION_TYPE_LABELS } from '../../constants/roles';
import { ROUTES } from '../../constants/routes';
import { validateRegisterForm } from '../../utils/validators';
import { geocodeLocation } from '../../utils/geocoding';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';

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

const ORG_TYPE_OPTIONS = Object.values(ORGANIZATION_TYPES).map((val) => ({
  value: val,
  label: ORGANIZATION_TYPE_LABELS[val],
}));

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    type: '',
    address: '',
    city: '',
    industrialArea: '',
    lat: null,
    lng: null,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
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
      if (errors.location) setErrors((prev) => ({ ...prev, location: '' }));
      toast.success(
        coords.displayName
          ? `Located: ${coords.displayName}. Click map to fine-tune.`
          : `Map centered on ${form.city || 'selected location'}. Click map to fine-tune.`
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
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateRegisterForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      toast.error('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      toast.success('Registration submitted! Status: Pending verification.');
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Register Your Organization</h1>
          <p className="mt-1 text-sm text-slate-600">
            Join the SpareLink industrial spare-parts network. New organizations start as{' '}
            <span className="font-medium text-orange-700">Pending verification</span>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Organization Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Precision Gears Pvt. Ltd."
              error={errors.name}
              required
            />
            <Select
              label="Organization Type"
              name="type"
              value={form.type}
              onChange={handleChange}
              options={ORG_TYPE_OPTIONS}
              placeholder="Select organization type"
              error={errors.type}
              required
            />
            <Input
              label="Contact Person"
              name="contactPerson"
              value={form.contactPerson}
              onChange={handleChange}
              placeholder="Full name"
              error={errors.contactPerson}
              required
            />
            <Input
              label="Phone Number"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="+91 98220 00000"
              error={errors.phone}
              required
            />
            <Input
              label="Work Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="ops@company.com"
              error={errors.email}
              required
            />
            <Input
              label="Industrial Area / MIDC"
              name="industrialArea"
              value={form.industrialArea}
              onChange={handleChange}
              placeholder="e.g. Chakan MIDC"
              error={errors.industrialArea}
              required
            />
            <Input
              label="City"
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="Pune"
              error={errors.city}
              required
            />
            <Input
              label="Street / Plot Address"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Plot No., Sector, Landmark"
              error={errors.address}
              required
            />
            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={handleChange}
              placeholder="Min 6 characters"
              error={errors.password}
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
            <Input
              label="Confirm Password"
              name="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter password"
              error={errors.confirmPassword}
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirm((p) => !p)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-navy-900" />
                Pick Facility Location on Map <span className="text-red-600">*</span>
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
                <span className="text-xs font-mono text-slate-600">
                  {form.lat != null && form.lng != null
                    ? `Lat: ${form.lat}, Lng: ${form.lng}`
                    : 'Not selected yet'}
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
                zoom={form.lat != null && form.lng != null ? 11 : 5}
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
                    if (errors.location) setErrors((prev) => ({ ...prev, location: '' }));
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
              Click anywhere on the map to set your exact facility coordinates for distance calculations.
            </p>
            {errors.location && <p className="mt-1 text-xs text-red-600">{errors.location}</p>}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200 pt-5">
            <p className="text-sm text-slate-600">
              Already registered?{' '}
              <Link to={ROUTES.LOGIN} className="font-semibold text-navy-900 hover:underline">
                Sign in
              </Link>
            </p>
            <Button type="submit" loading={submitting} size="lg" className="w-full sm:w-auto">
              <UserPlus className="h-4 w-4" />
              Complete Registration
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
