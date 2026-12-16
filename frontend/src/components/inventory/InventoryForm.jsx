import { useState } from 'react';
import { ImagePlus, Save } from 'lucide-react';
import {
  PART_CATEGORIES,
  PART_VISIBILITY,
  PART_VISIBILITY_LABELS,
} from '../../constants/categories';
import { validatePartForm } from '../../utils/validators';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';

const VISIBILITY_OPTIONS = Object.values(PART_VISIBILITY).map((v) => ({
  value: v,
  label: PART_VISIBILITY_LABELS[v],
}));

export default function InventoryForm({
  initialValues = {},
  onSubmit,
  onCancel,
  submitLabel = 'Save Part',
  loading = false,
}) {
  const [form, setForm] = useState({
    name: initialValues.name || '',
    partNumber: initialValues.partNumber || '',
    category: initialValues.category || '',
    brand: initialValues.brand || '',
    model: initialValues.model || '',
    specifications: initialValues.specifications || '',
    quantity: initialValues.quantity ?? '',
    price: initialValues.price ?? '',
    description: initialValues.description || '',
    visibility: initialValues.visibility || PART_VISIBILITY.PUBLIC,
    imageUrl: initialValues.imageUrl || '',
    imageFile: null,
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, imageUrl: reader.result, imageFile: file }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validatePartForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    onSubmit({
      ...form,
      quantity: Number(form.quantity),
      price: Number(form.price),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Part Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="e.g. Deep Groove Ball Bearing 6205-2RS"
          error={errors.name}
          required
        />
        <Input
          label="Part Number / SKU"
          name="partNumber"
          value={form.partNumber}
          onChange={handleChange}
          placeholder="e.g. SKF-6205-2RS"
          error={errors.partNumber}
          required
        />
        <Select
          label="Category"
          name="category"
          value={form.category}
          onChange={handleChange}
          options={PART_CATEGORIES}
          placeholder="Select category"
          error={errors.category}
          required
        />
        <Input
          label="Brand / Manufacturer"
          name="brand"
          value={form.brand}
          onChange={handleChange}
          placeholder="e.g. SKF, ABB, Omron"
          error={errors.brand}
          required
        />
        <Input
          label="Model"
          name="model"
          value={form.model}
          onChange={handleChange}
          placeholder="e.g. 6205-2RS"
        />
        <Select
          label="Visibility"
          name="visibility"
          value={form.visibility}
          onChange={handleChange}
          options={VISIBILITY_OPTIONS}
          placeholder=""
        />
        <Input
          label="Quantity in Stock"
          name="quantity"
          type="number"
          min="0"
          step="1"
          value={form.quantity}
          onChange={handleChange}
          placeholder="0"
          error={errors.quantity}
          required
        />
        <Input
          label="Unit Price (INR)"
          name="price"
          type="number"
          min="0"
          step="1"
          value={form.price}
          onChange={handleChange}
          placeholder="0"
          error={errors.price}
          required
        />
      </div>

      <Input
        label="Technical Specifications"
        name="specifications"
        value={form.specifications}
        onChange={handleChange}
        placeholder="e.g. ID 25mm, OD 52mm, Width 15mm, Rubber Sealed"
      />

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-slate-700">
          Description &amp; Condition Notes
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          value={form.description}
          onChange={handleChange}
          placeholder="Condition, packaging, warehouse location, or compatibility notes..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">Part Image</label>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {form.imageUrl ? (
            <img
              src={form.imageUrl}
              alt="Part preview"
              className="h-24 w-32 rounded-lg border border-slate-200 object-cover bg-slate-50"
            />
          ) : (
            <div className="flex h-24 w-32 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
              No image
            </div>
          )}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
              <ImagePlus className="h-4 w-4" />
              Upload Image
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
            <p className="text-xs text-slate-500">PNG, JPG, or SVG preview supported.</p>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
        {onCancel && (
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={loading}>
          <Save className="h-4 w-4" />
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
