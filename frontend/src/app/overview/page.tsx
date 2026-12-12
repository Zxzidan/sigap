'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Home,
  Map,
} from 'lucide-react';
import { PublicPageShell } from '@/components/PublicPageShell';

type OverviewKey = 'beranda' | 'peta' | 'rencana' | 'kanal';

const APP_OVERVIEW_MODULES: Record<
  OverviewKey,
  {
    tab: string;
    title: string;
    summary: string;
    route: string;
    routeLabel: string;
    highlights: string[];
    badge: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  beranda: {
    tab: 'Status Saya',
    title: 'Kartu Aksi Personal Sesuai Lokasi & Keluarga',
    summary:
      'Halaman utama aplikasi langsung menjawab satu pertanyaan penting: apa yang harus dilakukan sekarang berdasarkan jarak rumah ke gunung api atau gempa terdekat.',
    route: '/beranda',
    routeLabel: 'Buka Status Saya',
    badge: 'Layar Inti S-05',
    Icon: Home,
    highlights: [
      'Menghitung jarak otomatis ke gunung api aktif & radius terlarang PVMBG.',
      'Menyesuaikan 3 tindakan utama untuk lansia, anak, disabilitas, dan kendaraan.',
      'Dilengkapi tombol Baca Suara (TTS), Bagikan ke keluarga, dan waktu pembaruan.',
    ],
  },
  peta: {
    tab: 'Peta Bahaya',
    title: 'Peta Interaktif Zona Bahaya & Posko Evakuasi BPBD',
    summary:
      'Visualisasi peta geohazard nasional dengan penanda level gunung api, lingkaran radius bahaya, gempa bumi terkini, serta titik shelter terdekat.',
    route: '/peta',
    routeLabel: 'Buka Peta Bahaya',
    badge: 'Layar Peta S-08',
    Icon: Map,
    highlights: [
      'Filter cepat untuk Gunung Api, Gempa Bumi, dan Titik Evakuasi.',
      'Panel detail shelter menampilkan kapasitas, fasilitas, nomor BPBD, dan rute.',
      'Tersedia Tampilan Daftar agar tetap mudah diakses pengguna pembaca layar.',
    ],
  },
  rencana: {
    tab: 'Rencana Siaga',
    title: 'Checklist Tas Siaga Dinamis & Rencana Evakuasi Offline',
    summary:
      'Seluruh persiapan keluarga tersimpan langsung di perangkat (IndexedDB) sehingga tetap dapat dibuka dan dicentang saat mode pesawat atau sinyal padam.',
    route: '/rencana',
    routeLabel: 'Buka Rencana Siaga',
    badge: 'Offline-First S-09',
    Icon: ClipboardCheck,
    highlights: [
      'Takaran air minum, masker, obat lansia, dan perlengkapan anak dihitung otomatis.',
      'Simpan titik kumpul, catatan rute, kontak darurat 112, serta ekspor cetak PDF.',
      'Mode Komunitas menghasilkan ringkasan situasi siap kirim ke grup WhatsApp RT/RW.',
    ],
  },
  kanal: {
    tab: 'Notifikasi & Bot',
    title: 'Peringatan Kenaikan Level, Bot Telegram & Mode Simulasi',
    summary:
      'Menjangkau warga melalui Web Push berprivasi geohash kasar maupun Bot Telegram tanpa perlu memasang aplikasi tambahan.',
    route: '/pengaturan#simulasi',
    routeLabel: 'Coba Panel Simulasi',
    badge: 'Multi-Kanal S-11',
    Icon: Bot,
    highlights: [
      'Peringatan Level IV (Awas) otomatis menembus jam tenang demi keselamatan.',
      'Perintah Bot Telegram /status semeru, /gempa, dan /langganan semeru.',
      'Panel Mode Simulasi khusus demo untuk menguji skenario Waspada ke Siaga/Awas.',
    ],
  },
};

export default function OverviewAplikasiPage() {
  const [overviewTab, setOverviewTab] = useState<OverviewKey>('beranda');
  const activeOverview = APP_OVERVIEW_MODULES[overviewTab];
  const ActiveOverviewIcon = activeOverview.Icon;

  return (
    <PublicPageShell>
      <section className="py-16 lg:py-24 bg-[var(--surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand)] mb-2">
              Overview Aplikasi
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] leading-tight">
              Empat modul inti dalam satu aplikasi web siap siaga.
            </h1>
            <p className="mt-3 text-base text-[var(--text-muted)] leading-relaxed max-w-[62ch] text-justify">
              Pilih salah satu modul di bawah untuk melihat bagaimana SIGAP bekerja dari
              pemantauan status hingga evakuasi offline.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Selector Column */}
            <div
              className="lg:col-span-4 flex flex-row lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0"
              role="tablist"
              aria-label="Pilih modul aplikasi SIGAP"
            >
              {(Object.keys(APP_OVERVIEW_MODULES) as OverviewKey[]).map((key, idx) => {
                const mod = APP_OVERVIEW_MODULES[key];
                const Icon = mod.Icon;
                const active = overviewTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setOverviewTab(key)}
                    className={`min-h-[56px] px-4 py-3 rounded-2xl border text-left flex items-center gap-3 shrink-0 lg:w-full transition-colors cursor-pointer focus:outline-none ${
                      active
                        ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-sm'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-transparent hover:bg-[var(--border)]/80'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-sm font-bold whitespace-nowrap">{mod.tab}</span>
                      <span
                        className={`hidden lg:block text-xs truncate ${
                          active ? 'text-white/85' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        0{idx + 1} · {mod.badge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Interactive Module Detail Panel */}
            <div className="lg:col-span-8 rounded-2xl bg-[var(--surface)] shadow-md p-6 sm:p-8 flex flex-col justify-between min-h-[340px]">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-bold px-3 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                    <ActiveOverviewIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{activeOverview.badge}</span>
                  </div>
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    Rute: {activeOverview.route}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)] leading-snug">
                  {activeOverview.title}
                </h2>

                <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed max-w-[64ch] text-justify">
                  {activeOverview.summary}
                </p>

                <ul className="space-y-2.5 pt-2">
                  {activeOverview.highlights.map((point, index) => (
                    <li key={index} className="flex items-start gap-2.5 text-sm text-[var(--text)]">
                      <CheckCircle2
                        className="h-5 w-5 text-[var(--brand)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[var(--text-muted)]">
                  Tersedia langsung di browser desktop maupun sebagai PWA di ponsel.
                </span>
                <Link
                  href={activeOverview.route}
                  className="tb-btn px-5 text-white text-sm whitespace-nowrap"
                  style={{ backgroundColor: 'var(--brand)' }}
                >
                  <span>{activeOverview.routeLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
