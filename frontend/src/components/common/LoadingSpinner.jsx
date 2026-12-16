export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-[60vh]' : 'py-12'
      }`}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-navy-900 border-t-transparent" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
