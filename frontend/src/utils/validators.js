export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  return /^[+]?[\d\s-]{8,15}$/.test(String(phone || '').trim());
}

export function isStrongPassword(password) {
  return typeof password === 'string' && password.length >= 6;
}

export function isNotPastDate(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selected = new Date(dateStr);
  selected.setHours(0, 0, 0, 0);
  return selected >= today;
}

export function validatePartForm(values) {
  const errors = {};
  if (!values.name?.trim()) errors.name = 'Part name is required';
  if (!values.partNumber?.trim()) errors.partNumber = 'Part number is required';
  if (!values.category?.trim()) errors.category = 'Category is required';
  if (!values.brand?.trim()) errors.brand = 'Brand is required';
  if (values.quantity === '' || values.quantity == null || Number(values.quantity) < 0 || !Number.isInteger(Number(values.quantity))) {
    errors.quantity = 'Enter a valid non-negative whole quantity';
  }
  if (values.price === '' || values.price == null || Number(values.price) < 0) {
    errors.price = 'Enter a valid non-negative price';
  }
  return errors;
}

export function validateRegisterForm(values) {
  const errors = {};
  if (!values.name?.trim()) errors.name = 'Organization name is required';
  if (!values.contactPerson?.trim()) errors.contactPerson = 'Contact person is required';
  if (!isValidEmail(values.email)) errors.email = 'Enter a valid email address';
  if (!isValidPhone(values.phone)) errors.phone = 'Enter a valid phone number';
  if (!isStrongPassword(values.password)) errors.password = 'Password must be at least 6 characters';
  if (values.password !== values.confirmPassword) errors.confirmPassword = 'Passwords do not match';
  if (!values.type) errors.type = 'Select an organization type';
  if (!values.address?.trim()) errors.address = 'Address is required';
  if (!values.city?.trim()) errors.city = 'City is required';
  if (!values.industrialArea?.trim()) errors.industrialArea = 'Industrial area is required';
  if (values.lat == null || values.lng == null) errors.location = 'Pick your facility location on the map';
  return errors;
}
