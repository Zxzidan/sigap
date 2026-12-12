'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LandingHero } from '@/components/LandingHero';
import { Logo } from '@/components/Logo';
import { PublicPageShell } from '@/components/PublicPageShell';

const SIGAP_PILLAR_CARDS = [
  {
    code: 'SI · SISTEM INFORMASI',
    title: 'Berbasis Sumber Resmi',
    description:
      'Terhubung dengan data gunung api, VONA, gempa bumi, dan potensi tsunami resmi dari MAGMA PVMBG Kementerian ESDM.',
  },
  {
    code: 'G · GEOHAZARD',
    title: 'Tetap Hidup Tanpa Sinyal',
    description:
      'Dirancang offline-first agar rencana evakuasi, checklist, dan panduan terakhir tetap terbuka saat jaringan terputus.',
  },
  {
    code: 'AP · AKSI PERSONAL',
    title: 'Inklusif untuk Keluarga',
    description:
      'Bukan sekadar peta data, melainkan langkah konkret yang mempertimbangkan lansia, anak, disabilitas, dan relawan warga.',
  },
] as const;

export default function TentangPage() {
  const [pillarsVisible, setPillarsVisible] = useState(false);
  const pillarGridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPillarsVisible(true);
      return;
    }

    const target = pillarGridRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setPillarsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPillarsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <PublicPageShell>
      {/* JUMBOTRON HERO WITH AMBIENT VIDEO BACKGROUND */}
      <LandingHero />

      {/* MENGENAL SIGAP */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <Logo size={40} />
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">
                  Mengenal SIGAP
                </h2>
                <p className="text-xs font-semibold text-[var(--brand)]">
                  Sistem Informasi Geohazard &amp; Aksi Personal
                </p>
              </div>
            </div>
            <p className="text-base text-[var(--text-muted)] leading-relaxed max-w-[48ch] text-justify">
              Indonesia berada di Cincin Api Pasifik dengan lebih dari seratus gunung api aktif.
              SIGAP hadir sebagai pendamping digital yang mengubah informasi kebencanaan geologi
              resmi menjadi langkah keselamatan yang tenang, sederhana, dan langsung bisa dijalankan
              setiap keluarga.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/overview"
                className="tb-btn px-5 text-white text-sm whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand)' }}
              >
                <span>Lihat Overview Aplikasi</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/beranda"
                className="tb-btn px-5 border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm whitespace-nowrap hover:border-[var(--brand)]"
              >
                <span>Buka Dashboard</span>
              </Link>
            </div>
          </div>

          <div ref={pillarGridRef} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {SIGAP_PILLAR_CARDS.map((card, index) => (
              <div
                key={card.code}
                style={{ transitionDelay: pillarsVisible ? `${index * 140}ms` : '0ms' }}
                className={`p-5 rounded-2xl bg-[var(--surface)] shadow-md space-y-2 transition-all duration-700 ease-out ${
                  pillarsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
                }`}
              >
                <p className="text-xs font-mono font-bold text-[var(--brand)]">{card.code}</p>
                <h3 className="font-extrabold text-base text-[var(--text)]">{card.title}</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed text-justify">
                  {card.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
