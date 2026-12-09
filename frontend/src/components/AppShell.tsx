'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ClipboardCheck, Home, LogIn, LogOut, Map, Settings, User } from 'lucide-react';
import { Logo } from './Logo';
import { OfflineBanner } from './OfflineBanner';
import { SimulationRibbon } from './SimulationRibbon';
import { ToastBanner } from './ToastBanner';
import { BottomNav } from './BottomNav';
import { useApp } from './AppProvider';

const APP_NAV = [
  { href: '/beranda', label: 'Status Saya', Icon: Home },
  { href: '/peta', label: 'Peta Bahaya', Icon: Map },
  { href: '/rencana', label: 'Rencana Siaga', Icon: ClipboardCheck },
  { href: '/belajar', label: 'Belajar', Icon: BookOpen },
  { href: '/pengaturan', label: 'Pengaturan', Icon: Settings },
];

const PUBLIC_PAGES = ['/', '/login', '/register'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useApp();
  const isPublicPage = PUBLIC_PAGES.includes(pathname);

  return (
    <div className="min-h-screen flex flex-col">
      <SimulationRibbon />
      <OfflineBanner />
      <ToastBanner />

      {!isPublicPage && (
        <header className="no-print hidden md:block sticky top-0 z-[950] h-[68px] bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--border)]">
          <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-4">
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
                    className={`h-10 px-3 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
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

            <div className="flex items-center gap-2 shrink-0">
              {user ? (
                <>
                  <span className="h-9 px-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-bold text-[var(--text)] inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
                    <span className="max-w-[120px] truncate">{user.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    className="h-9 px-3 rounded-xl border border-[var(--border)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text)] inline-flex items-center gap-1.5"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  className="h-9 px-3.5 rounded-xl bg-[var(--brand)] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Masuk</span>
                </Link>
              )}
            </div>
          </div>
        </header>
      )}

      <main className={`flex-1 ${isPublicPage ? '' : 'pb-24 md:pb-12'}`}>{children}</main>
      <BottomNav />
    </div>
  );
}
