import { useState } from 'react';
import { Send } from 'lucide-react';
import { PART_CATEGORIES } from '../../constants/categories';
import { URGENCY_LEVELS, URGENCY_OPTIONS } from '../../constants/urgency';
import { isNotPastDate } from '../../utils/validators';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';

export default function RequestForm({
  initialValues = {},
  suppliers = [],
  onSubmit,
  onCancel,
  loading = false,
}) {
  const todayStr = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    partId: initialValues.partId || '',
    partName: initialValues.partName || '',
    partNumber: initialValues.partNumber || '',
    category: initialValues.category || '',
    quantity: initialValues.quantity || 1,
    preferredBrand: initialValues.preferredBrand || '',
    specifications: initialValues.specifications || '',
    urgency: initialValues.urgency || URGENCY_LEVELS.NORMAL,
    requiredDate: initialValues.requiredDate || todayStr,
    description: initialValues.description || '',
    supplierOrgId: initialValues.supplierOrgId || '',
  });

  const [errors, setErrors] = useState({});

  const supplierOptions = suppliers.map((s) => ({
    value: s.id,
    label: `${s.name} (${s.industrialArea})`,
  }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.partName.trim()) nextErrors.partName = 'Part name is required';
    if (!form.category) nextErrors.category = 'Category is required';
    if (!form.quantity || Number(form.quantity) < 1) {
      nextErrors.quantity = 'Quantity must be at least 1';
    }
    if (!isNotPastDate(form.requiredDate)) {
      nextErrors.requiredDate = 'Required date cannot be in the past';
    }
    if (!form.partId && !form.supplierOrgId) {
      nextErrors.supplierOrgId = 'Select a target supplier organization';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      ...form,
      quantity: Number(form.quantity),
      supplierOrgId: form.supplierOrgId || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Part Name"
          name="partName"
          value={form.partName}
          onChange={handleChange}
          placeholder="e.g. Deep Groove Ball Bearing 6205-2RS"
          error={errors.partName}
          required
        />
        <Input
          label="Part Number"
          name="partNumber"
          value={form.partNumber}
          onChange={handleChange}
          placeholder="e.g. SKF-6205-2RS"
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
          label="Quantity Needed"
          name="quantity"
          type="number"
          min="1"
          step="1"
          value={form.quantity}
          onChange={handleChange}
          error={errors.quantity}
          required
        />
        <Input
          label="Preferred Brand"
          name="preferredBrand"
          value={form.preferredBrand}
          onChange={handleChange}
          placeholder="e.g. SKF, FAG, Any"
        />
        <Select
          label="Urgency Level"
          name="urgency"
          value={form.urgency}
          onChange={handleChange}
          options={URGENCY_OPTIONS}
          placeholder=""
          required
        />
        <Input
          label="Required By Date"
          name="requiredDate"
          type="date"
          min={todayStr}
          value={form.requiredDate}
          onChange={handleChange}
          error={errors.requiredDate}
          required
        />
        <Select
          label={form.partId ? 'Target Supplier (Part Owner)' : 'Target Supplier'}
          name="supplierOrgId"
          value={form.supplierOrgId}
          onChange={handleChange}
          options={supplierOptions}
          placeholder="Select supplier organization"
          error={errors.supplierOrgId}
          disabled={Boolean(form.partId)}
          required
        />
      </div>

      <Input
        label="Technical Specifications"
        name="specifications"
        value={form.specifications}
        onChange={handleChange}
        placeholder="Dimensions, voltage, pressure rating, mounting type..."
      />

      <div>
        <label htmlFor="req-desc" className="mb-1.5 block text-sm font-medium text-slate-700">
          Description / Downtime Context
        </label>
        <textarea
          id="req-desc"
          name="description"
          rows={3}
          value={form.description}
          onChange={handleChange}
          placeholder="Explain urgency, machine details, or pickup instructions..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
        />
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
        {onCancel && (
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={loading}>
          <Send className="h-4 w-4" />
          Submit Request
        </Button>
      </div>
    </form>
  );
}
