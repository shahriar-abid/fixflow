import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Label } from '@/components/ui/label';

// A labelled dropdown built from shadcn/ui's NativeSelect (a styled browser <select>,
// so name/value/onChange work exactly like a normal form field).
//   <Select label="Property" name="property" value={...} onChange={...}
//           options={[{ value: '1', label: 'Lakeview Heights' }]} placeholder="Select a property" />
export default function Select({ label, error, id, options = [], placeholder, className = '', ...props }) {
  const selectId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <Label htmlFor={selectId} className="mb-2 text-ink-2">
          {label}
        </Label>
      )}
      {/* NativeSelect wraps the <select> in a div that is only as wide as its text.
          "*:w-full" makes every direct child of this div (that wrapper) full width. */}
      <div className="*:w-full">
        <NativeSelect id={selectId} aria-invalid={error ? true : undefined} {...props}>
          {placeholder && <NativeSelectOption value="">{placeholder}</NativeSelectOption>}
          {options.map((o) => (
            <NativeSelectOption key={o.value} value={o.value}>
              {o.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
