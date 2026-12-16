import readXlsxFile from 'read-excel-file';
import { PART_CATEGORIES, PART_VISIBILITY } from '../constants/categories';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUploadFile(file) {
  if (!file) return 'Please select a file.';
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!['csv', 'xlsx'].includes(ext)) {
    return 'Unsupported file type. Please upload a .csv or .xlsx file.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File size exceeds the 5 MB limit.';
  }
  return null;
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeHeader(header) {
  return String(header || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function mapRowToObject(headers, values) {
  const obj = {};
  headers.forEach((h, idx) => {
    const key = normalizeHeader(h);
    const val = values[idx] ?? '';
    if (key === 'name' || key === 'partname') obj.name = String(val).trim();
    else if (key === 'partnumber' || key === 'partno' || key === 'sku') obj.partNumber = String(val).trim();
    else if (key === 'category') obj.category = String(val).trim();
    else if (key === 'brand' || key === 'manufacturer') obj.brand = String(val).trim();
    else if (key === 'model') obj.model = String(val).trim();
    else if (key === 'specifications' || key === 'specs') obj.specifications = String(val).trim();
    else if (key === 'quantity' || key === 'qty' || key === 'stock') obj.quantity = val;
    else if (key === 'price' || key === 'unitprice') obj.price = val;
    else if (key === 'description' || key === 'desc') obj.description = String(val).trim();
    else if (key === 'visibility') obj.visibility = String(val).trim().toUpperCase();
  });
  return obj;
}

export function validateParsedRow(row, index) {
  const missingFields = [];
  const errors = [];

  if (!row.name) missingFields.push('name');
  if (!row.partNumber) missingFields.push('partNumber');
  if (!row.category) missingFields.push('category');
  else if (!PART_CATEGORIES.includes(row.category)) {
    errors.push(`Invalid category "${row.category}"`);
  }
  if (!row.brand) missingFields.push('brand');

  const qty = Number(row.quantity);
  if (row.quantity === '' || row.quantity == null || Number.isNaN(qty) || qty < 0 || !Number.isInteger(qty)) {
    errors.push('Quantity must be a non-negative integer');
  }

  const price = Number(row.price);
  if (row.price === '' || row.price == null || Number.isNaN(price) || price < 0) {
    errors.push('Price must be a non-negative number');
  }

  if (row.visibility && !Object.values(PART_VISIBILITY).includes(row.visibility)) {
    errors.push(`Invalid visibility "${row.visibility}"`);
  }

  if (missingFields.length > 0) {
    errors.unshift(`Missing: ${missingFields.join(', ')}`);
  }

  return {
    ...row,
    rowNumber: index + 1,
    quantity: Number.isNaN(qty) ? row.quantity : qty,
    price: Number.isNaN(price) ? row.price : price,
    visibility: row.visibility || PART_VISIBILITY.PUBLIC,
    missingFields,
    errors,
    isValid: errors.length === 0,
  };
}

export async function parseInventoryFile(file) {
  const ext = file.name.split('.').pop()?.toLowerCase();
  let rows = [];

  if (ext === 'csv') {
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new Error('The CSV file must contain a header row and at least one data row.');
    }
    const headers = parseCsvLine(lines[0]);
    rows = lines.slice(1).map((line) => mapRowToObject(headers, parseCsvLine(line)));
  } else if (ext === 'xlsx') {
    const rawRows = await readXlsxFile(file);
    if (!rawRows || rawRows.length < 2) {
      throw new Error('The Excel file must contain a header row and at least one data row.');
    }
    const headers = rawRows[0];
    rows = rawRows
      .slice(1)
      .filter((r) => r.some((cell) => cell !== null && String(cell).trim() !== ''))
      .map((r) => mapRowToObject(headers, r));
  } else {
    throw new Error('Unsupported file format.');
  }

  return rows.map((row, idx) => validateParsedRow(row, idx));
}
