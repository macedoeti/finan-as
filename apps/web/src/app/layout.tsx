import type { Metadata, Viewport } from 'next';
import './globals.css';
import { APP_NAME } from '@acme/utils';
import { AuthProvider } from '@/providers/auth-provider';
import { FeedbackProvider } from '@/providers/feedback-provider';
import { PrivacyProvider } from '@/providers/privacy-provider';

export const metadata: Metadata = {
  title: APP_NAME,
  description: 'nucon: no controle sem controle, com uma vida financeira mais clara e leve.',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#127b4a',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="font-sans">
        <AuthProvider>
          <PrivacyProvider>
            <FeedbackProvider>{children}</FeedbackProvider>
          </PrivacyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
