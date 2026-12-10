'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BellRing,
  BookOpen,
  ClipboardCheck,
  Flame,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  Settings,
  User,
  UserCog,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { OfflineBanner } from './OfflineBanner';
import { SimulationRibbon } from './SimulationRibbon';
import { ToastBanner } from './ToastBanner';
import { useApp } from './AppProvider';

const PUBLIC_PAGES = ['/', '/login', '/register'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, volcanoes, isOffline, isSimulationActive } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const isPublicPage = PUBLIC_PAGES.includes(pathname);

  // Close drawer & user menu on route change
  useEffect(() => {
    setSidebarOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  // Close user dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isPublicPage) {
    return (
      <div className="min-h-screen flex flex-col">
        <ToastBanner />
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  const elevatedVolcanoCount = volcanoes.filter((v) => v.level >= 2).length;
  const userInitials = user
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('')
    : 'SG';

  const handleSignOut = async () => {
    setUserMenuOpen(false);
    await logout();
    router.push('/');
  };

  const navItems = [
    {
      href: '/beranda',
      label: 'Dashboard',
      Icon: LayoutDashboard,
      badge: null as null | { text: string; tone: 'neutral' | 'danger' | 'brand' },
    },
    {
      href: '/peta',
      label: 'Peta Bahaya',
      Icon: Map,
      badge: { text: 'Live', tone: 'brand' as const },
    },
    {
      href: '/gunung/semeru',
      label: 'Status Gunung Api',
      Icon: Flame,
      badge:
        elevatedVolcanoCount > 0
          ? { text: String(elevatedVolcanoCount), tone: 'danger' as const }
          : null,
    },
    {
      href: '/rencana',
      label: 'Rencana Siaga',
      Icon: ClipboardCheck,
      badge: { text: 'Offline', tone: 'neutral' as const },
    },
    {
      href: '/belajar',
      label: 'Belajar & Kuis',
      Icon: BookOpen,
      badge: null,
    },
    {
      href: '/profil',
      label: 'Edit Profil',
      Icon: UserCog,
      badge: null,
    },
    {
      href: '/pengaturan',
      label: 'Pengaturan',
      Icon: Settings,
      badge: isSimulationActive ? { text: 'SIM', tone: 'danger' as const } : null,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <ToastBanner />

      {/* FIXED TOP BAR (Flowbite Dashboard Pattern — Spacious h-16) */}
      <nav
        aria-label="Top navigation bar"
        className="no-print fixed top-0 z-50 w-full h-16 bg-[var(--surface)] border-b border-[var(--border)]"
      >
        <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center justify-start gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-controls="top-bar-sidebar"
              aria-expanded={sidebarOpen}
              className="sm:hidden inline-flex items-center justify-center p-2 rounded-lg text-[var(--text)] hover:bg-[var(--surface-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
            >
              <span className="sr-only">Buka sidebar</span>
              {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <Link href="/" className="flex items-center ms-1 md:me-12 gap-2.5">
              <Logo size={30} />
              <span className="self-center text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap text-[var(--text)]">
                SIGAP
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {/* Connection / Mode Status Pill */}
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                isOffline
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-[var(--brand-soft)] text-[var(--brand)] border-[var(--brand)]/25'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: isOffline ? '#D97706' : '#2E7D32' }}
              />
              <span>{isOffline ? 'Mode Offline' : 'MAGMA Terhubung'}</span>
            </span>

            {/* User Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--brand)] p-0.5"
              >
                <span className="sr-only">Buka menu pengguna</span>
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-xs text-white shadow-sm"
                  style={{ backgroundColor: 'var(--brand)' }}
                >
                  {user ? userInitials : <User className="w-4 h-4" />}
                </span>
              </button>

              {userMenuOpen && (
                <div
                  id="dropdown-user"
                  role="menu"
                  className="absolute right-0 mt-2 z-50 w-56 bg-[var(--surface)] border border-[var(--border)] rounded-xl shadow-xl overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-subtle)]/60">
                    <p className="text-sm font-bold text-[var(--text)] truncate">
                      {user ? user.name : 'Mode Tamu (Offline)'}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {user ? user.email : 'Data tersimpan di perangkat'}
                    </p>
                  </div>
                  <ul className="p-2 text-sm font-medium space-y-0.5">
                    <li>
                      <Link
                        href="/beranda"
                        role="menuitem"
                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[var(--brand)]" />
                        <span>Dashboard</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/profil"
                        role="menuitem"
                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <UserCog className="w-4 h-4 text-[var(--brand)]" />
                        <span>Edit Profil</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/rencana"
                        role="menuitem"
                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <ClipboardCheck className="w-4 h-4 text-[var(--brand)]" />
                        <span>Rencana Siaga</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/pengaturan"
                        role="menuitem"
                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <Settings className="w-4 h-4 text-[var(--brand)]" />
                        <span>Pengaturan</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/"
                        role="menuitem"
                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <Home className="w-4 h-4 text-[var(--text-muted)]" />
                        <span>Landing Page</span>
                      </Link>
                    </li>
                    <li className="pt-1 mt-1 border-t border-[var(--border)]">
                      {user ? (
                        <button
                          type="button"
                          onClick={handleSignOut}
                          role="menuitem"
                          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-rose-700 hover:bg-rose-50 text-left font-semibold"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Keluar</span>
                        </button>
                      ) : (
                        <Link
                          href="/login"
                          role="menuitem"
                          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[var(--brand)] hover:bg-[var(--brand-soft)] font-semibold"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>Masuk / Daftar</span>
                        </Link>
                      )}
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-black/40 sm:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* FIXED LEFT SIDEBAR (w-64, Flowbite Pattern) */}
      <aside
        id="top-bar-sidebar"
        aria-label="Sidebar navigasi dashboard"
        className={`no-print fixed top-0 left-0 z-40 w-64 h-full pt-16 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } sm:translate-x-0`}
      >
        <div className="h-full px-4 py-6 overflow-y-auto bg-[var(--surface)] border-e border-[var(--border)] flex flex-col justify-between">
          <div>
            <p className="px-3 mb-3 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Menu Utama
            </p>
            <ul className="space-y-2 font-medium">
              {navItems.map(({ href, label, Icon, badge }) => {
                const active =
                  href === '/gunung/semeru'
                    ? pathname.startsWith('/gunung') || pathname.startsWith('/gempa')
                    : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors group ${
                        active
                          ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                          : 'text-[var(--text)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      <Icon
                        className={`shrink-0 w-5 h-5 transition-colors ${
                          active
                            ? 'text-[var(--brand)]'
                            : 'text-[var(--text-muted)] group-hover:text-[var(--brand)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="flex-1 ms-3 whitespace-nowrap truncate">{label}</span>
                      {badge && (
                        <span
                          className={`ms-2 text-xs font-bold px-2 py-0.5 rounded-full ${
                            badge.tone === 'danger'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : badge.tone === 'brand'
                              ? 'bg-[var(--brand)] text-white'
                              : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border)]'
                          }`}
                        >
                          {badge.text}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Bottom Sidebar Footer */}
          <div className="pt-4 mt-6 border-t border-[var(--border)] space-y-1.5">
            <Link
              href="/pengaturan#simulasi"
              className="flex items-center px-3 py-2 rounded-xl text-xs font-bold text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
            >
              <BellRing className="w-4 h-4 me-2.5 text-[var(--brand)]" aria-hidden="true" />
              <span>Simulasi & Bot Telegram</span>
            </Link>

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center w-full px-3 py-2.5 rounded-xl text-sm font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-5 h-5 me-3" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="flex items-center px-3 py-2.5 rounded-xl text-sm font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)] transition-colors"
              >
                <LogIn className="w-5 h-5 me-3" aria-hidden="true" />
                <span>Masuk / Daftar</span>
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN DASHBOARD CANVAS (sm:ml-64 pt-16) */}
      <div className="sm:ml-64 pt-16 min-h-screen flex flex-col">
        <SimulationRibbon />
        <OfflineBanner />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
