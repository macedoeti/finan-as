import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function Input({ label, error, className = '', ...props }: InputProps) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
      {label}
      <input
        className={`rounded-xl border px-3 py-2.5 text-sm outline-none transition focus:ring-2 ${
          error
            ? 'border-rose-300 bg-rose-50/60 focus:border-rose-400 focus:ring-rose-100'
            : 'border-slate-300 focus:border-brand-500 focus:ring-brand-100'
        } ${className}`}
        {...props}
      />
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </label>
  );
}
