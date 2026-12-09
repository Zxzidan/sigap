'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ClipboardCheck, Home, Map, Settings } from 'lucide-react';
import { Logo } from './Logo';
import { OfflineBanner } from './OfflineBanner';
import { SimulationRibbon } from './SimulationRibbon';
import { ToastBanner } from './ToastBanner';
import { BottomNav } from './BottomNav';

const APP_NAV = [
  { href: '/beranda', label: 'Status Saya', Icon: Home },
  { href: '/peta', label: 'Peta Bahaya', Icon: Map },
  { href: '/rencana', label: 'Rencana Siaga', Icon: ClipboardCheck },
  { href: '/belajar', label: 'Belajar', Icon: BookOpen },
  { href: '/pengaturan', label: 'Pengaturan', Icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === '/';

  return (
    <div className="min-h-screen flex flex-col">
      <SimulationRibbon />
      <OfflineBanner />
      <ToastBanner />

      {!isLanding && (
        <header className="no-print hidden md:block sticky top-0 z-[950] h-[68px] bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--border)]">
          <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-6">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <Logo size={34} />
              <span className="font-extrabold text-base tracking-tight text-[var(--text)]">
                Tangguh Bumi
              </span>
            </Link>

            <nav aria-label="Navigasi aplikasi desktop" className="flex items-center gap-1">
              {APP_NAV.map(({ href, label, Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`h-10 px-3.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>

            <Link
              href="/"
              className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--brand)] whitespace-nowrap"
            >
              Halaman Utama
            </Link>
          </div>
        </header>
      )}

      <main className={`flex-1 ${isLanding ? '' : 'pb-24 md:pb-12'}`}>{children}</main>
      <BottomNav />
    </div>
  );
}
