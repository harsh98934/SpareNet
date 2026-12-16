import { useState } from 'react';
import { Link } from 'react-router';
import { CheckCircle2, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import { bulkUploadInventory } from '../../services/inventoryService';
import { parseInventoryFile, validateUploadFile } from '../../utils/fileParser';
import { ROUTES } from '../../constants/routes';
import FileUpload from '../../components/inventory/FileUpload';
import ImportPreviewTable from '../../components/inventory/ImportPreviewTable';
import Button from '../../components/common/Button';

export default function UploadInventory() {
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState(null);

  const handleFileSelect = async (selected) => {
    setSummary(null);
    setProgress(0);
    const validationErr = validateUploadFile(selected);
    if (validationErr) {
      setFile(null);
      setParsedRows([]);
      setFileError(validationErr);
      toast.error(validationErr);
      return;
    }

    setFile(selected);
    setFileError('');

    try {
      const rows = await parseInventoryFile(selected);
      setParsedRows(rows);
    } catch (err) {
      setParsedRows([]);
      setFileError(err.message || 'Could not parse file.');
      toast.error(err.message || 'Could not parse file.');
    }
  };

  const validRows = parsedRows.filter((r) => r.isValid);
  const invalidCount = parsedRows.length - validRows.length;

  const handleCancel = () => {
    setFile(null);
    setFileError('');
    setParsedRows([]);
    setProgress(0);
    setSummary(null);
  };

  const handleConfirmImport = async () => {
    if (validRows.length === 0) {
      toast.error('No valid rows available to import.');
      return;
    }

    setImporting(true);
    setProgress(35);
    try {
      const timer = setTimeout(() => setProgress(75), 150);
      const res = await bulkUploadInventory({ file, validRows });
      clearTimeout(timer);
      setProgress(100);
      setSummary({
        importedCount: res.importedCount,
        skippedInvalidCount: invalidCount,
      });
      toast.success(`Imported ${res.importedCount} spare parts`);
    } catch (err) {
      setProgress(0);
      toast.error(err.message || 'Bulk import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bulk Upload Inventory</h1>
          <p className="mt-1 text-sm text-slate-600">
            Import multiple spare parts from a .csv or .xlsx spreadsheet with instant validation.
          </p>
        </div>
        <Link to={ROUTES.INVENTORY}>
          <Button variant="outline">Back to Inventory</Button>
        </Link>
      </div>

      <FileUpload selectedFile={file} onFileSelect={handleFileSelect} error={fileError} />

      {importing && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex justify-between text-xs font-medium text-slate-700">
            <span>Importing valid rows...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-navy-900 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {summary && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-5">
          <div className="flex items-center gap-2 text-base font-semibold text-green-800">
            <CheckCircle2 className="h-5 w-5" />
            Import Complete
          </div>
          <p className="mt-1 text-sm text-green-700">
            Successfully imported <strong>{summary.importedCount}</strong> valid rows.{' '}
            {summary.skippedInvalidCount > 0 && (
              <span>
                <strong>{summary.skippedInvalidCount}</strong> invalid rows were skipped.
              </span>
            )}
          </p>
          <div className="mt-4">
            <Link to={ROUTES.INVENTORY}>
              <Button size="sm">View My Inventory</Button>
            </Link>
          </div>
        </div>
      )}

      {parsedRows.length > 0 && !summary && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="font-medium text-slate-800">Total rows: {parsedRows.length}</span>
              <span className="font-medium text-green-700">Valid: {validRows.length}</span>
              <span className="font-medium text-red-700">Invalid: {invalidCount}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Button variant="outline" onClick={handleCancel} disabled={importing}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmImport}
                loading={importing}
                disabled={validRows.length === 0}
              >
                <Upload className="h-4 w-4" />
                Confirm Import ({validRows.length})
              </Button>
            </div>
          </div>

          <ImportPreviewTable rows={parsedRows} />
        </div>
      )}
    </div>
  );
}
