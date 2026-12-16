import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, FileText, UploadCloud } from 'lucide-react';
import { formatFileSize } from '../../utils/formatters';

export default function FileUpload({ selectedFile, onFileSelect, error }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const triggerPick = (accept) => {
    if (!inputRef.current) return;
    inputRef.current.accept = accept;
    inputRef.current.value = '';
    inputRef.current.click();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelect(file);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragging ? 'border-navy-800 bg-navy-50' : 'border-slate-300 bg-white'
        }`}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-navy-100 text-navy-900">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-slate-900">
          Drag and drop your inventory file here
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Supported formats: .csv and .xlsx (Max size: 5 MB)
        </p>

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelect(file);
          }}
        />

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => triggerPick('.xlsx')}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Select Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => triggerPick('.csv')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <FileText className="h-4 w-4" />
            Select CSV (.csv)
          </button>
          <a
            href="/templates/inventory-template.csv"
            download="inventory-template.csv"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-navy-900 hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
            Sample Template
          </a>
        </div>
      </div>

      {selectedFile && (
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
          <span className="font-medium text-slate-900 truncate">{selectedFile.name}</span>
          <span className="ml-3 shrink-0 text-xs text-slate-500">
            {formatFileSize(selectedFile.size)}
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
