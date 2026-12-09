'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ClipboardCheck, Home, Map, Settings } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/beranda', label: 'Beranda', Icon: Home },
  { href: '/peta', label: 'Peta', Icon: Map },
  { href: '/rencana', label: 'Rencana', Icon: ClipboardCheck },
  { href: '/belajar', label: 'Belajar', Icon: BookOpen },
  { href: '/pengaturan', label: 'Pengaturan', Icon: Settings },
];

const PUBLIC_PAGES = ['/', '/login', '/register'];

export function BottomNav() {
  const pathname = usePathname();

  if (PUBLIC_PAGES.includes(pathname)) return null;

  return (
    <nav
      aria-label="Navigasi utama mobile"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-[1000] bg-[var(--surface)] border-t border-[var(--border)] shadow-[0_-2px_10px_rgba(0,0,0,0.06)]"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[58px] flex flex-col items-center justify-center gap-1 py-2 px-1 text-xs font-semibold transition-colors ${
                active
                  ? 'text-[var(--brand)] bg-[var(--brand-soft)]/60'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
