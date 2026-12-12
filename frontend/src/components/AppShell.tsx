'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Flame,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  Radio,
  Search,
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

const PUBLIC_PAGES = [
  '/',
  '/tentang',
  '/overview',
  '/perbandingan',
  '/fitur',
  '/cara-kerja',
  '/login',
  '/register',
];

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/beranda')) return 'Dashboard';
  if (pathname.startsWith('/zona-aksi')) return 'Zona & Aksi';
  if (pathname.startsWith('/peringatan')) return 'Feed CAP';
  if (pathname.startsWith('/peta')) return 'Peta Bahaya';
  if (pathname.startsWith('/gunung')) return 'Gunung Api';
  if (pathname.startsWith('/gempa')) return 'Kajian Gempa';
  if (pathname.startsWith('/rencana')) return 'Rencana';
  if (pathname.startsWith('/profil')) return 'Edit Profil';
  if (pathname.startsWith('/pengaturan')) return 'Pengaturan';
  return 'Dashboard';
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, volcanoes, capFeed, magmaV2Dashboard, isOffline, isSimulationActive } =
    useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const isPublicPage = PUBLIC_PAGES.includes(pathname);

  useEffect(() => {
    setSidebarOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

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
  const capTotal = capFeed?.analytics?.totals?.total_entries ?? 0;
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

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim().toLowerCase();
    if (!q) return;
    const matched = volcanoes.find(
      (v) => v.name.toLowerCase().includes(q) || v.slug.toLowerCase().includes(q)
    );
    if (matched) {
      router.push(`/gunung/${matched.slug}`);
      setQuickSearch('');
      return;
    }
    router.push('/peta');
    setQuickSearch('');
  };

  const navItems = [
    {
      href: '/beranda',
      label: 'Dashboard',
      Icon: LayoutDashboard,
      badge: null as null | { text: string; tone: 'neutral' | 'danger' | 'brand' },
    },
    {
      href: '/zona-aksi',
      label: 'Zona & Aksi',
      Icon: Compass,
      badge: null,
    },
    {
      href: '/peringatan',
      label: 'Feed CAP',
      Icon: Radio,
      badge: capTotal > 0 ? { text: String(capTotal), tone: 'brand' as const } : null,
    },
    {
      href: '/peta',
      label: 'Peta Bahaya',
      Icon: Map,
      badge: { text: 'Live', tone: 'brand' as const },
    },
    {
      href: '/gunung/semeru',
      label: 'Gunung Api',
      Icon: Flame,
      badge:
        elevatedVolcanoCount > 0
          ? { text: String(elevatedVolcanoCount), tone: 'danger' as const }
          : null,
    },
    {
      href: '/rencana',
      label: 'Rencana',
      Icon: ClipboardCheck,
      badge: { text: 'Offline', tone: 'neutral' as const },
    },
    {
      href: '/pengaturan',
      label: 'Pengaturan',
      Icon: Settings,
      badge: isSimulationActive ? { text: 'SIM', tone: 'danger' as const } : null,
    },
  ];

  const pageTitle = getPageTitle(pathname);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <ToastBanner />

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* FULL-HEIGHT LEFT SIDEBAR (Figma Sales Dashboard Pattern) */}
      <aside
        id="top-bar-sidebar"
        aria-label="Sidebar navigasi dashboard"
        className={`no-print fixed top-0 left-0 z-50 w-64 h-full bg-[var(--surface)] border-r border-[var(--border)] transition-transform duration-200 flex flex-col justify-between ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="px-5 pt-6 pb-4 flex flex-col flex-1 overflow-y-auto">
          {/* Brand Header inside Sidebar */}
          <div className="flex items-center justify-between gap-2 px-1 mb-8">
            <Link href="/tentang" className="flex items-center gap-2.5 min-w-0">
              <Logo size={36} />
              <div className="leading-tight min-w-0">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-[var(--text)] block">
                  SIGAP
                </span>
                <span className="text-[11px] font-semibold text-[var(--text-muted)] block truncate">
                  Geohazard & Aksi Personal
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
              aria-label="Tutup sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Primary Menu List */}
          <ul className="space-y-2">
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
                    className={`flex items-center gap-3 px-3.5 py-3 rounded-[14px] text-[14px] transition-all group ${
                      active
                        ? 'bg-[var(--brand)] text-white font-semibold shadow-[0_14px_24px_-6px_rgba(31,95,91,0.35)]'
                        : 'text-[var(--text-muted)] font-medium hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Icon
                      className={`shrink-0 w-5 h-5 transition-colors ${
                        active
                          ? 'text-white'
                          : 'text-[var(--text-muted)] group-hover:text-[var(--brand)]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="flex-1 whitespace-nowrap">{label}</span>
                    {badge && (
                      <span
                        className={`shrink-0 whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          active
                            ? 'bg-white/20 text-white'
                            : badge.tone === 'danger'
                            ? 'bg-[#FFE2E5] text-[#C62828] dark:bg-rose-950/60 dark:text-rose-200'
                            : badge.tone === 'brand'
                            ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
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

            {/* Sign Out / Login inline at bottom of menu list like Figma */}
            <li className="pt-2">
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center gap-3.5 w-full px-4 py-3.5 rounded-[16px] text-[14px] font-medium text-[var(--text-muted)] hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300 transition-colors"
                >
                  <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-3.5 w-full px-4 py-3.5 rounded-[16px] text-[14px] font-medium text-[var(--text-muted)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] transition-colors"
                >
                  <LogIn className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Masuk / Daftar</span>
                </Link>
              )}
            </li>
          </ul>

          {/* Bottom Promo / Live Status Card (mirrors Figma bottom card) */}
          <div className="mt-auto pt-6">
            <div className="relative overflow-hidden rounded-[20px] p-5 text-white bg-gradient-to-br from-[#1F5F5B] via-[#1B5350] to-[#133D3B] shadow-[0_14px_28px_-8px_rgba(31,95,91,0.4)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-white/10"
              />
              <div className="relative space-y-3 text-center">
                <div className="mx-auto h-11 w-11 rounded-[14px] bg-white text-[var(--brand)] flex items-center justify-center shadow-sm">
                  <Radio className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold leading-tight">MAGMA Live</p>
                  <p className="text-[11px] text-white/85 leading-snug">
                    {capTotal > 0
                      ? `${capTotal} alert CAP aktif`
                      : 'Pantauan KRB & simulasi'}
                  </p>
                </div>
                <Link
                  href="/pengaturan#simulasi"
                  className="inline-flex items-center justify-center w-full h-10 rounded-[10px] bg-white text-[#1F5F5B] text-xs font-bold hover:bg-white/90 transition-colors"
                >
                  Simulasi &amp; Bot
                </Link>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT SHELL (lg:ml-64) */}
      <div className="lg:ml-64 min-h-screen flex flex-col">
        {/* TOP BAR (Figma Pattern: Page Title + Search Bar + Live Bell + User Profile) */}
        <header
          aria-label="Top navigation bar"
          className="no-print sticky top-0 z-30 h-20 bg-[var(--surface)]/95 backdrop-blur-sm border-b border-[var(--border)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-controls="top-bar-sidebar"
              aria-expanded={sidebarOpen}
              className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-xl text-[var(--text)] hover:bg-[var(--surface-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
            >
              <span className="sr-only">Buka sidebar</span>
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text)] truncate">
              {pageTitle}
            </h1>
          </div>

          {/* Center Search Bar (like Figma "Search here...") */}
          <form
            onSubmit={handleQuickSearchSubmit}
            className="hidden md:flex items-center flex-1 max-w-md mx-4"
          >
            <div className="relative w-full">
              <Search className="h-4 w-4 text-[var(--brand)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Cari gunung api (Semeru, Merapi, Ibu)..."
                aria-label="Cari gunung api"
                className="w-full h-12 pl-11 pr-4 rounded-[16px] bg-[var(--surface-subtle)] border border-transparent focus:border-[var(--brand)]/40 focus:bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none transition-colors"
              />
            </div>
          </form>

          {/* Right Utilities: Connection Status, Notification Bell, User Profile Dropdown */}
          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-[12px] text-xs font-semibold border ${
                isOffline
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800'
                  : 'bg-[var(--brand-soft)] text-[var(--brand)] border-[var(--brand)]/20'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: isOffline ? '#D97706' : '#2E7D32' }}
              />
              <span>
                {isOffline
                  ? 'Mode Offline'
                  : magmaV2Dashboard?.available
                  ? 'MAGMA API v2 Live'
                  : 'MAGMA Public API'}
              </span>
            </span>

            {/* Notification Bell Icon Box (SIGAP Soft Teal) */}
            <Link
              href="/pengaturan#notifikasi"
              aria-label="Pengaturan notifikasi bahaya"
              className="relative h-11 w-11 rounded-[12px] bg-[var(--brand-soft)] border border-[var(--brand)]/20 flex items-center justify-center text-[var(--brand)] hover:scale-[1.03] transition-transform"
            >
              <Bell className="h-5 w-5" />
              {capTotal > 0 && (
                <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#C62828] ring-2 ring-[var(--brand-soft)]" />
              )}
            </Link>

            {/* User Profile Dropdown (Avatar + Name + Role + Chevron) */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-3 pl-1 pr-2 py-1 rounded-[14px] hover:bg-[var(--surface-subtle)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              >
                <span
                  className="h-11 w-11 rounded-[14px] flex items-center justify-center font-bold text-sm text-white shadow-sm shrink-0"
                  style={{ backgroundColor: 'var(--brand)' }}
                >
                  {user ? userInitials : <User className="w-5 h-5" />}
                </span>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-sm font-semibold text-[var(--text)] max-w-[120px] truncate">
                    {user ? user.name : 'Mode Tamu'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] capitalize">
                    {user ? user.role : 'Offline'}
                  </p>
                </div>
                <ChevronDown className="hidden sm:block h-4 w-4 text-[var(--text-muted)]" />
              </button>

              {userMenuOpen && (
                <div
                  id="dropdown-user"
                  role="menu"
                  className="absolute right-0 mt-2 z-50 w-56 bg-[var(--surface)] border border-[var(--border)] rounded-[16px] shadow-xl overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-subtle)]">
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
                        className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[var(--brand)]" />
                        <span>Dashboard</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/profil"
                        role="menuitem"
                        className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <UserCog className="w-4 h-4 text-[var(--brand)]" />
                        <span>Edit Profil</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/rencana"
                        role="menuitem"
                        className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <ClipboardCheck className="w-4 h-4 text-[var(--brand)]" />
                        <span>Rencana Siaga</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/pengaturan"
                        role="menuitem"
                        className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                      >
                        <Settings className="w-4 h-4 text-[var(--brand)]" />
                        <span>Pengaturan</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/"
                        role="menuitem"
                        className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-[var(--text)] hover:bg-[var(--surface-subtle)]"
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
                          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left font-semibold"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Keluar</span>
                        </button>
                      ) : (
                        <Link
                          href="/login"
                          role="menuitem"
                          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-[var(--brand)] hover:bg-[var(--brand-soft)] font-semibold"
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
        </header>

        <SimulationRibbon />
        <OfflineBanner />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
