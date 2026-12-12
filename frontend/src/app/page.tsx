'use client';

import React from 'react';
import { LandingHero } from '@/components/LandingHero';
import { PublicPageShell } from '@/components/PublicPageShell';

const PARTNER_AGENCIES = [
  {
    id: 'esdm',
    name: 'Kementerian ESDM',
    logo: '/images/partners/esdm.svg',
    href: 'https://www.esdm.go.id',
  },
  {
    id: 'pvmbg',
    name: 'PVMBG · MAGMA Indonesia',
    logo: '/images/partners/pvmbg.svg',
    href: 'https://magma.esdm.go.id',
  },
  {
    id: 'bmkg',
    name: 'BMKG',
    logo: '/images/partners/bmkg.png',
    href: 'https://www.bmkg.go.id',
  },
  {
    id: 'bnpb',
    name: 'BNPB',
    logo: '/images/partners/bnpb.png',
    href: 'https://bnpb.go.id',
  },
  {
    id: 'basarnas',
    name: 'BASARNAS',
    logo: '/images/partners/basarnas.png',
    href: 'https://basarnas.go.id',
  },
];

export default function LandingWebsitePage() {
  return (
    <PublicPageShell>
      <LandingHero />

      {/* OFFICIAL MINISTRY & AGENCY PARTNER LOGO STRIP */}
      <section
        id="mitra"
        aria-label="Kementerian dan lembaga mitra data resmi"
        className="border-b border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <h2 className="text-sm sm:text-base font-extrabold text-[var(--text)] text-center mb-7">
            Sinergi Sumber Data &amp; Ekosistem Kebencanaan Resmi
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 sm:gap-8 items-center">
            {PARTNER_AGENCIES.map((agency) => (
              <a
                key={agency.id}
                href={agency.href}
                target="_blank"
                rel="noopener noreferrer"
                title={agency.name}
                className="group flex flex-col items-center justify-center gap-3 py-3 px-2 rounded-2xl hover:bg-[var(--bg)] transition-colors"
              >
                <img
                  src={agency.logo}
                  alt={`Logo ${agency.name}`}
                  className="h-14 sm:h-16 w-auto max-w-[140px] object-contain transition-transform duration-200 group-hover:scale-105"
                />
                <span className="text-xs font-bold text-[var(--text-muted)] group-hover:text-[var(--text)] text-center whitespace-nowrap">
                  {agency.name}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
