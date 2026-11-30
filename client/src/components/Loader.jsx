// <Loader />  or  <Loader fullPage />
export default function Loader({ fullPage = false }) {
  return (
    <div className={`flex items-center justify-center ${fullPage ? 'min-h-screen' : 'py-12'}`}>
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-line border-t-primary" />
    </div>
  );
}
