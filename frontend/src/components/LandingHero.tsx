'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { HeroVideoBackground } from '@/components/HeroVideoBackground';

export function LandingHero() {
  return (
    <section className="relative w-full overflow-hidden min-h-[480px] sm:min-h-[560px] lg:aspect-video lg:min-h-[600px] lg:max-h-[calc(100vh-72px)] flex items-center py-14 sm:py-16 lg:py-20">
      <HeroVideoBackground />
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand)]">
            SIGAP · Sistem Informasi Geohazard &amp; Aksi Personal
          </p>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-[var(--text)]">
            Dari data teknis, jadi langkah nyata.
          </h1>

          <p className="text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-[54ch] text-justify">
            SIGAP menerjemahkan data resmi MAGMA PVMBG menjadi panduan evakuasi personal sesuai
            lokasi dan keluarga Anda, bahkan saat offline.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/beranda"
              className="tb-btn px-6 text-white text-base whitespace-nowrap shadow-sm"
              style={{ backgroundColor: 'var(--brand)' }}
            >
              <span>Buka Aplikasi</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href="/register"
              className="tb-btn px-6 border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-base whitespace-nowrap hover:border-[var(--brand)]"
            >
              <span>Buat Akun Siaga</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
