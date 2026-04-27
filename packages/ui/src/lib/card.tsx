import type { HTMLAttributes, PropsWithChildren } from 'react';

export function Card({
  children,
  className = '',
  ...props
}: PropsWithChildren<HTMLAttributes<HTMLDivElement>>) {
  return (
    <div
      className={`rounded-xl2 border border-slate-200 bg-white p-5 shadow-soft ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
