'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PublicPageShell } from '@/components/PublicPageShell';

const STEPS = [
  {
    num: '01',
    title: 'Daftar atau Buka Langsung',
    desc: 'Masuk dengan akun SIGAP (Warga/Relawan) atau gunakan Mode Tamu saat butuh informasi cepat.',
  },
  {
    num: '02',
    title: 'Atur Lokasi & Profil Keluarga',
    desc: 'Pilih lokasi via GPS atau manual, lalu catat lansia, anak, disabilitas, dan kendaraan evakuasi.',
  },
  {
    num: '03',
    title: 'Pantau Status & Simpan Offline',
    desc: 'Dapatkan Kartu Aksi, simpan posko BPBD terdekat ke rencana keluarga, dan aktifkan peringatan level.',
  },
] as const;

export default function CaraKerjaPage() {
  return (
    <PublicPageShell>
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand)] mb-2">
              Cara Kerja
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] leading-tight">
              Siap siaga dalam kurang dari 60 detik.
            </h1>
            <p className="mt-3 text-base text-[var(--text-muted)] text-justify">
              Buat akun warga atau relawan untuk menyimpan profil, atau langsung coba tanpa akun.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {STEPS.map((step) => (
              <div key={step.num} className="pt-6 border-t-2 border-[var(--border)]">
                <span className="text-sm font-extrabold font-mono text-[var(--brand)]">
                  {step.num}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-[var(--text)]">{step.title}</h2>
                <p className="mt-2 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed text-justify">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            <Link
              href="/beranda"
              className="tb-btn px-6 text-white text-sm sm:text-base whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand)' }}
            >
              <span>Mulai Sekarang</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/register"
              className="tb-btn px-6 border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm sm:text-base whitespace-nowrap hover:border-[var(--brand)]"
            >
              <span>Daftar Akun Siaga</span>
            </Link>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
