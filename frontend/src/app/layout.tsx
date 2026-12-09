import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProvider } from '@/components/AppProvider';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SimulationRibbon } from '@/components/SimulationRibbon';
import { ToastBanner } from '@/components/ToastBanner';
import { BottomNav } from '@/components/BottomNav';

export const metadata: Metadata = {
  title: 'Tangguh Bumi — Dari data teknis, jadi langkah nyata',
  description:
    'PWA pendamping siaga bencana geologi berbasis data resmi MAGMA PVMBG: panduan tindakan personal, peta evakuasi, dan mode offline.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Tangguh Bumi',
  },
};

export const viewport: Viewport = {
  themeColor: '#1F5F5B',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <AppProvider>
          <div className="min-h-screen flex flex-col">
            <SimulationRibbon />
            <OfflineBanner />
            <ToastBanner />
            <main className="flex-1 pb-24">{children}</main>
            <BottomNav />
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
