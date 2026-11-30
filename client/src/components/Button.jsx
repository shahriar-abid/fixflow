import { Loader2 } from 'lucide-react';
import { Button as UiButton } from '@/components/ui/button';

// Our app's button. It wraps the shadcn/ui button and adds a `loading` state.
//   <Button>Save</Button>
//   <Button variant="secondary">Back</Button>
//   <Button variant="danger" loading={saving}>Delete</Button>
//
// Our variant names -> shadcn's variant names
const VARIANTS = {
  primary: 'default',
  secondary: 'outline',
  danger: 'destructive',
  ghost: 'ghost',
  link: 'link',
};

export default function Button({ variant = 'primary', loading = false, children, ...props }) {
  return (
    <UiButton variant={VARIANTS[variant]} disabled={loading || props.disabled} {...props}>
      {/* While loading, show a spinning icon and keep the button disabled */}
      {loading && <Loader2 className="animate-spin" />}
      {children}
    </UiButton>
  );
}
