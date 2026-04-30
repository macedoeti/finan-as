'use client';

import { usePrivacy } from '@/providers/privacy-provider';

interface MoneyValueProps {
  value: string;
  className?: string;
  maskedValue?: string;
}

export function MoneyValue({ value, className, maskedValue = 'R$ •••••' }: MoneyValueProps) {
  const { valuesVisible } = usePrivacy();

  return (
    <span className={['whitespace-nowrap tabular-nums leading-none tracking-tight', className].filter(Boolean).join(' ')}>
      {valuesVisible ? value : maskedValue}
    </span>
  );
}
