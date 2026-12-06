import { useId, type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Input({
  label,
  error,
  hint,
  id,
  className = '',
  required,
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descId = error || hint ? `${inputId}-desc` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-medium text-slate-700">
        {label}
        {required ? <span className="text-red-700 ml-0.5">*</span> : null}
      </label>
      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={descId}
        className={`h-9 w-full rounded-md border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 disabled:bg-slate-50 disabled:text-slate-500 ${
          error
            ? 'border-red-500 focus-visible:border-red-600 focus-visible:ring-red-600/20'
            : 'border-slate-300 hover:border-slate-400 focus-visible:border-[#15803D] focus-visible:ring-emerald-700/20'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p id={descId} role="alert" className="text-xs text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={descId} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
