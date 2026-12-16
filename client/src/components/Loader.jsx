export default function Loader({ fullPage = false }) {
  return (
    <div className={`flex items-center justify-center ${fullPage ? 'min-h-screen' : 'py-16'}`}>
      <div className="size-6 animate-spin rounded-full border-2 border-line border-t-ink" />
    </div>
  );
}
