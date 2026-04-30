'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'nucon.valuesVisible';
const PRIVACY_EVENT = 'nucon:privacy-change';

function persistPrivacyState(next: boolean) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, String(next));
  window.dispatchEvent(new CustomEvent(PRIVACY_EVENT, { detail: next }));
}

interface PrivacyContextValue {
  valuesVisible: boolean;
  toggleValuesVisible: () => void;
}

const PrivacyContext = createContext<PrivacyContextValue | null>(null);

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [valuesVisible, setValuesVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const syncPrivacy = () => {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      setValuesVisible(stored === 'true');
    };

    const handlePrivacyChange = (event: Event) => {
      const customEvent = event as CustomEvent<boolean>;
      setValuesVisible(Boolean(customEvent.detail));
    };

    syncPrivacy();
    window.addEventListener('storage', syncPrivacy);
    window.addEventListener(PRIVACY_EVENT, handlePrivacyChange);

    return () => {
      window.removeEventListener('storage', syncPrivacy);
      window.removeEventListener(PRIVACY_EVENT, handlePrivacyChange);
    };
  }, []);

  const value = useMemo<PrivacyContextValue>(
    () => ({
      valuesVisible,
      toggleValuesVisible: () => {
        setValuesVisible((current) => {
          const next = !current;
          persistPrivacyState(next);
          return next;
        });
      },
    }),
    [valuesVisible],
  );

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy() {
  const context = useContext(PrivacyContext);

  if (!context) {
    throw new Error('usePrivacy must be used within PrivacyProvider');
  }

  return context;
}

export function protectFinancialValues() {
  persistPrivacyState(false);
}
