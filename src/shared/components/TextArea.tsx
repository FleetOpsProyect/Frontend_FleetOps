import { useId, type TextareaHTMLAttributes } from 'react';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function TextArea({
  label,
  error,
  hint,
  id,
  className = '',
  required,
  rows = 3,
  ...rest
}: TextAreaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const descId = error || hint ? `${textareaId}-desc` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={textareaId} className="text-xs font-medium text-slate-700">
        {label}
        {required ? <span className="text-red-700 ml-0.5">*</span> : null}
      </label>
      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={descId}
        className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 disabled:bg-slate-50 disabled:text-slate-500 ${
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
