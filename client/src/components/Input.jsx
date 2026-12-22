import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

import { fieldStyle } from './fieldStyle';

// error is the message under the field, className goes on the wrapper div
// type="password" also gets an eye button to show or hide the text
export default function Input({ label, error, id, type = 'text', className = '', ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const Icon = show ? EyeOff : Eye;
  const inputId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={show ? 'text' : type}
          className={`h-11 ${fieldStyle(error)} ${isPassword ? 'pr-11' : ''}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-ink-3 hover:text-ink"
          >
            <Icon className="size-5" />
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
