'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { StatusBadge } from '@/components/StatusBadge';

type PersonaKey = 'keluarga' | 'perantau' | 'relawan';

const PERSONA_CARDS: Record<
  PersonaKey,
  {
    label: string;
    context: string;
    headline: string;
    meaning: string;
    actions: string[];
  }
> = {
  keluarga: {
    label: 'Keluarga + 1 Lansia',
    context: 'Candipuro, Lumajang · 16 km dari G. Semeru',
    headline: 'Bersiap untuk evakuasi.',
    meaning:
      'Aktivitas Semeru meningkat. Rumah Anda berada di luar zona bahaya 13 km saat ini, tetapi bisa berubah bila status naik.',
    actions: [
      'Siapkan tas siaga sekarang untuk 4 anggota (1 lansia, 2 anak) termasuk obat rutin 7 hari dan masker N95.',
      'Sepakati titik kumpul di Lapangan Desa Penanggal (3,2 km) dan hubungi kontak darurat keluarga.',
      'Siagakan helm bervisor, kacamata pelindung abu, dan bahan bakar sepeda motor penuh.',
    ],
  },
  perantau: {
    label: 'Mahasiswa Perantau',
    context: 'Malang · 42 km dari G. Semeru',
    headline: 'Tetap waspada, pantau arah abu vulkanik.',
    meaning:
      'Lokasi kos Anda berada di luar zona bahaya utama saat ini. Hujan abu tipis mungkin terbawa angin ke arah barat daya.',
    actions: [
      'Siapkan masker penutup hidung dan mulut serta kacamata saat berkendara keluar.',
      'Aktifkan notifikasi ambang gempa M4.5+ dan perubahan level gunung di sekitar Malang.',
      'Simpan kontak darurat 112 dan nomor keluarga inti di mode offline perangkat.',
    ],
  },
  relawan: {
    label: 'Relawan & Ketua RT',
    context: 'Mode Komunitas · Kab. Lumajang',
    headline: 'Sebarkan ringkasan terverifikasi ke grup warga.',
    meaning:
      'Warga membutuhkan informasi singkat yang menenangkan tanpa istilah teknis dan langsung memuat lokasi posko BPBD.',
    actions: [
      'Buat laporan situasi otomatis berbasis data MAGMA PVMBG untuk dibagikan ke grup WhatsApp RT/RW.',
      'Verifikasi daftar warga lansia dan disabilitas yang memerlukan jemputan evakuasi lebih awal.',
      'Gunakan bot Telegram /status semeru untuk cek cepat saat aplikasi belum terpasang.',
    ],
  },
};

export default function PerbandinganPage() {
  const [persona, setPersona] = useState<PersonaKey>('keluarga');
  const activePersona = PERSONA_CARDS[persona];

  return (
    <PublicPageShell>
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand)] mb-2">
              Perbandingan
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] leading-tight">
              Kami tidak mengganti MAGMA. Kami membuatnya mudah ditindaklanjuti.
            </h1>
            <p className="mt-3 text-base text-[var(--text-muted)] leading-relaxed max-w-[65ch] text-justify">
              Bandingkan laporan vulkanologi mentah dengan Kartu Aksi Personal yang langsung
              menyesuaikan profil pengguna.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 tb-card p-6 flex flex-col justify-between bg-[var(--surface-subtle)]/70">
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border)]">
                  <span className="text-sm font-extrabold text-[var(--text)]">
                    Laporan Teknis Mentah (PVMBG)
                  </span>
                  <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)]">
                    VONA: ORANGE
                  </span>
                </div>

                <div className="mt-4 font-mono text-xs sm:text-sm text-[var(--text-muted)] space-y-3 leading-relaxed text-justify">
                  <p>
                    G. Semeru (3.676 mdpl) terekam 18 kali gempa Letusan/Erupsi amplitudo 12 hingga
                    22 mm lama gempa 65 sampai 115 detik, serta 4 kali gempa Guguran amplitudo 4
                    sampai 8 mm.
                  </p>
                  <p>
                    Kolom abu teramati 600 m di atas puncak condong ke barat daya. Tidak
                    beraktivitas di sektor tenggara sepanjang Besuk Kobokan sejauh 8 km serta 500 m
                    sempadan sungai hingga 13 km dari puncak.
                  </p>
                </div>
              </div>

              <p className="mt-6 pt-4 border-t border-[var(--border)] text-xs text-[var(--text-muted)] text-justify">
                Akurat secara ilmiah, tetapi istilah amplitudo, VONA, dan KRB sering sulit
                diterjemahkan cepat oleh warga awam dan lansia.
              </p>
            </div>

            <div className="lg:col-span-7 tb-card p-6 border-2 border-[var(--brand)] flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
                  <span className="text-sm font-extrabold text-[var(--brand)]">
                    Kartu Aksi Personal SIGAP
                  </span>

                  <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Pilih contoh profil pengguna">
                    {(Object.keys(PERSONA_CARDS) as PersonaKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={persona === key}
                        onClick={() => setPersona(key)}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-bold transition-colors ${
                          persona === key
                            ? 'bg-[var(--brand)] text-white'
                            : 'bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--border)]/60'
                        }`}
                      >
                        {PERSONA_CARDS[key].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge level={3} label="Siaga · Contoh" size="sm" />
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      {activePersona.context}
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text)]">
                    {activePersona.headline}
                  </h2>

                  <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed text-justify">
                    {activePersona.meaning}
                  </p>

                  <ol className="space-y-2.5 pt-1">
                    {activePersona.actions.map((step, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <span
                          className="h-6 w-6 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white mt-0.5"
                          style={{ backgroundColor: 'var(--brand)' }}
                        >
                          {index + 1}
                        </span>
                        <span className="text-sm text-[var(--text)] leading-snug">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span>Sumber tindakan kritis: template tervalidasi PVMBG (bukan AI bebas).</span>
                <Link href="/beranda" className="font-bold text-[var(--brand)] hover:underline">
                  Coba dengan lokasi Anda ›
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
