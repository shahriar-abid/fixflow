import Card from '../../components/Card';

export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-2xl font-bold text-primary">FixFlow</p>
          <p className="text-sm text-ink-3">Property maintenance, made simple</p>
        </div>
        <Card title={title} subtitle={subtitle}>
          {children}
        </Card>
      </div>
    </div>
  );
}
