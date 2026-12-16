import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// The centred card used by both Login and Signup (built from shadcn/ui's Card).
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-2xl font-bold text-primary">FixFlow</p>
          <p className="text-sm text-muted-foreground">Property maintenance, made simple</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-bold">{title}</CardTitle>
            <CardDescription>{subtitle}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </div>
  );
}
