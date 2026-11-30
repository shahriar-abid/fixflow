import { Input as UiInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// A labelled text field built from shadcn/ui's Input and Label.
//   <Input label="Email" name="email" value={...} onChange={...} error={errors.email} />
// `error` is the message shown under the field (from the server's errors array).
// `className` styles the wrapper div (e.g. "sm:col-span-2").
export default function Input({ label, error, id, className = '', ...props }) {
  const inputId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <Label htmlFor={inputId} className="mb-2 text-ink-2">
          {label}
        </Label>
      )}
      {/* aria-invalid turns the border red (shadcn style) and tells screen readers */}
      <UiInput id={inputId} aria-invalid={error ? true : undefined} {...props} />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
