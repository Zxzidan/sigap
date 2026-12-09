'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BellRing,
  BookOpen,
  Bot,
  CheckCircle2,
  Map,
  MapPin,
  Menu,
  Mountain,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { StatusBadge } from '@/components/StatusBadge';
import { useApp } from '@/components/AppProvider';
import { formatWibTime } from '@/lib/geo';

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

export default function LandingWebsitePage() {
  const { volcanoes, earthquakes, lastUpdatedAt } = useApp();
  const [persona, setPersona] = useState<PersonaKey>('keluarga');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const semeru = volcanoes.find((v) => v.slug === 'semeru') ?? volcanoes[0];
  const activePersona = PERSONA_CARDS[persona];

  const featuredVolcanoes =
    volcanoes.length > 0
      ? volcanoes.slice(0, 4)
      : [
          {
            slug: 'semeru',
            name: 'Gunung Semeru',
            province: 'Jawa Timur',
            level: 2 as const,
            level_label: 'Waspada',
            danger_radius_km: 8,
          },
          {
            slug: 'merapi',
            name: 'Gunung Merapi',
            province: 'DI Yogyakarta & Jateng',
            level: 3 as const,
            level_label: 'Siaga',
            danger_radius_km: 7,
          },
          {
            slug: 'bromo',
            name: 'Gunung Bromo',
            province: 'Jawa Timur',
            level: 2 as const,
            level_label: 'Waspada',
            danger_radius_km: 1.5,
          },
          {
            slug: 'lewotobi-laki-laki',
            name: 'G. Lewotobi Laki-Laki',
            province: 'Nusa Tenggara Timur',
            level: 4 as const,
            level_label: 'Awas',
            danger_radius_km: 7,
          },
        ];

  const latestQuake = earthquakes[0];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* SINGLE-LINE DESKTOP NAVBAR (72px) */}
      <header className="sticky top-0 z-50 h-[72px] bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <Logo size={36} />
            <span className="font-extrabold text-lg tracking-tight text-[var(--text)]">
              Tangguh Bumi
            </span>
          </Link>

          <nav aria-label="Navigasi website" className="hidden md:flex items-center gap-7 text-sm font-semibold text-[var(--text-muted)]">
            <a href="#status-live" className="hover:text-[var(--text)] transition-colors whitespace-nowrap">
              Status Live
            </a>
            <a href="#perbandingan" className="hover:text-[var(--text)] transition-colors whitespace-nowrap">
              Perbandingan
            </a>
            <a href="#fitur" className="hover:text-[var(--text)] transition-colors whitespace-nowrap">
              Fitur
            </a>
            <a href="#cara-kerja" className="hover:text-[var(--text)] transition-colors whitespace-nowrap">
              Cara Kerja
            </a>
            <Link href="/belajar" className="hover:text-[var(--text)] transition-colors whitespace-nowrap">
              Edukasi
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <Link
              href="/peta"
              className="h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm font-bold text-[var(--text)] inline-flex items-center hover:border-[var(--brand)] whitespace-nowrap transition-colors"
            >
              Lihat Peta Bahaya
            </Link>
            <Link
              href="/beranda"
              className="h-11 px-5 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2 whitespace-nowrap transition-colors"
              style={{ backgroundColor: 'var(--brand)' }}
            >
              <span>Buka Aplikasi</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="md:hidden h-11 w-11 rounded-xl border border-[var(--border)] flex items-center justify-center text-[var(--text)]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[var(--surface)] border-b border-[var(--border)] px-4 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col space-y-1 text-sm font-semibold">
              <a
                href="#status-live"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-xl hover:bg-[var(--surface-subtle)]"
              >
                Status Live
              </a>
              <a
                href="#perbandingan"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-xl hover:bg-[var(--surface-subtle)]"
              >
                Perbandingan
              </a>
              <a
                href="#fitur"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-xl hover:bg-[var(--surface-subtle)]"
              >
                Fitur
              </a>
              <a
                href="#cara-kerja"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-xl hover:bg-[var(--surface-subtle)]"
              >
                Cara Kerja
              </a>
            </div>
            <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[var(--border)]">
              <Link
                href="/beranda"
                className="tb-btn text-white text-sm"
                style={{ backgroundColor: 'var(--brand)' }}
              >
                Buka Aplikasi
              </Link>
              <Link
                href="/peta"
                className="tb-btn border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm"
              >
                Lihat Peta Bahaya
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* SECTION 1: ASYMMETRIC SPLIT HERO (Max 4 text elements, fits desktop viewport) */}
      <section className="pt-12 pb-14 lg:pt-16 lg:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand)]">
              Lapisan Aksi Personal di Atas MAGMA PVMBG
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-[var(--text)]">
              Dari data teknis, jadi langkah nyata.
            </h1>

            <p className="text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-[54ch]">
              Tangguh Bumi menerjemahkan status gunung api dan gempa resmi menjadi panduan tindakan
              personal yang tetap bisa dibuka tanpa internet.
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
                href="/peta"
                className="tb-btn px-6 border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-base whitespace-nowrap hover:border-[var(--brand)]"
              >
                <Map className="h-5 w-5 text-[var(--brand)]" aria-hidden="true" />
                <span>Lihat Peta Bahaya</span>
              </Link>
            </div>
          </div>

          {/* Right Real Visual + Live ActionCard Preview */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] shadow-md">
              <img
                src="/images/hero-semeru.jpg"
                alt="Pemandangan pagi Gunung Semeru di atas perbukitan hijau Lumajang, Jawa Timur"
                className="w-full aspect-[16/10] object-cover block"
              />
              <div className="p-4 sm:p-5 bg-[var(--surface)] border-t border-[var(--border)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      level={semeru?.level ?? 2}
                      label={semeru?.level_label ?? 'Waspada'}
                      size="sm"
                    />
                    <span className="text-sm font-bold text-[var(--text)]">
                      {semeru?.name ?? 'Gunung Semeru'} · Radius {semeru?.danger_radius_km ?? 8} km
                    </span>
                  </div>
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    MAGMA · {formatWibTime(semeru?.fetched_at ?? lastUpdatedAt)}
                  </span>
                </div>
                <p className="text-sm text-[var(--text)] font-semibold">
                  Tetap waspada, hindari sektor aliran sungai berhulu puncak dan periksa tas siaga
                  keluarga Anda.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: LIVE GEOHAZARD STATUS BAND (Distinct horizontal strip layout) */}
      <section
        id="status-live"
        aria-label="Status bencana geologi terkini"
        className="border-y border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-extrabold text-[var(--text)]">
              Pantauan Resmi MAGMA Indonesia & BMKG Terkini
            </h2>
            <Link
              href="/peta"
              className="text-xs font-bold text-[var(--brand)] hover:underline inline-flex items-center gap-1"
            >
              <span>Buka peta nasional</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {featuredVolcanoes.map((v) => (
              <Link
                key={v.slug}
                href={`/gunung/${v.slug}`}
                className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--brand)] transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[var(--text)] truncate">{v.name}</span>
                  <StatusBadge level={v.level} label={v.level_label} size="sm" />
                </div>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {v.province} · Radius {v.danger_radius_km} km
                </p>
              </Link>
            ))}

            <Link
              href={latestQuake ? `/gempa/${latestQuake.id}` : '/peta'}
              className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--brand-soft)]/50 hover:border-[var(--brand)] transition-colors flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-[var(--text)] inline-flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
                  <span>Gempa M{latestQuake ? latestQuake.magnitude.toFixed(1) : '4.2'}</span>
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]">
                  Terkini
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {latestQuake ? latestQuake.region : '32 km Barat Daya Lumajang, Jawa Timur'}
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE BEFORE/AFTER COMPARISON (Technical MAGMA vs Tangguh Bumi) */}
      <section id="perbandingan" className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] leading-tight">
              Kami tidak mengganti MAGMA. Kami membuatnya mudah ditindaklanjuti.
            </h2>
            <p className="mt-3 text-base text-[var(--text-muted)] leading-relaxed max-w-[65ch]">
              Laporan vulkanologi lengkap sangat penting bagi ahli, namun saat panik warga butuh
              jawaban langsung: apa artinya bagi keluarga saya sekarang?
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left: Raw MAGMA Technical Text */}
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

                <div className="mt-4 font-mono text-xs sm:text-sm text-[var(--text-muted)] space-y-3 leading-relaxed">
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

              <p className="mt-6 pt-4 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
                Akurat secara ilmiah, tetapi istilah amplitudo, VONA, dan KRB sering sulit
                diterjemahkan cepat oleh warga awam dan lansia.
              </p>
            </div>

            {/* Right: Interactive Tangguh Bumi ActionCard */}
            <div className="lg:col-span-7 tb-card p-6 border-2 border-[var(--brand)] flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
                  <span className="text-sm font-extrabold text-[var(--brand)]">
                    Kartu Aksi Personal Tangguh Bumi
                  </span>

                  {/* Interactive Persona Switcher */}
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

                  <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--text)]">
                    {activePersona.headline}
                  </h3>

                  <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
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

      {/* SECTION 4: ASYMMETRIC 4-CELL BENTO GRID (With real visual & surface diversity) */}
      <section id="fitur" className="py-16 lg:py-24 bg-[var(--surface)] border-y border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand)] mb-2">
              Dirancang untuk Kondisi Darurat
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] leading-tight">
              Satu sistem yang tetap berguna saat sinyal melemah.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Cell 1: Brand Tinted Surface (7 cols) */}
            <div
              className="lg:col-span-7 rounded-2xl p-7 sm:p-8 text-white flex flex-col justify-between min-h-[280px]"
              style={{ backgroundColor: '#1F5F5B' }}
            >
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <h3 className="text-2xl font-extrabold leading-snug">
                  Tindakan Kritis Tervalidasi, Ringkasan AI Berpagar Ketat
                </h3>
                <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-[58ch]">
                  Panduan evakuasi tidak pernah dikarang bebas oleh AI. LLM hanya menyederhanakan
                  teks laporan resmi PVMBG menjadi bahasa awam dengan pemeriksaan otomatis terhadap
                  angka dan nama tempat.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 text-xs font-bold">
                <span className="px-3 py-1.5 rounded-full bg-white/15">Sumber resmi selalu menang</span>
                <span className="px-3 py-1.5 rounded-full bg-white/15">Mode suara TTS & Teks Besar</span>
                <span className="px-3 py-1.5 rounded-full bg-white/15">Kontras WCAG AA</span>
              </div>
            </div>

            {/* Cell 2: Real Editorial Photography Surface (5 cols) */}
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] flex flex-col">
              <img
                src="/images/evacuation-ready.jpg"
                alt="Tas siaga bencana berisi air minum, masker N95, senter, map dokumen kedap air, dan kotak P3K di meja rumah"
                className="w-full h-52 object-cover block"
              />
              <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--brand)] mb-1">
                    <WifiOff className="h-4 w-4" aria-hidden="true" />
                    <span>Offline-First (IndexedDB + Service Worker)</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-[var(--text)]">
                    Checklist Tas Siaga & Rencana Keluarga
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">
                    Kebutuhan air, obat rutin lansia, perlengkapan anak, dan rute evakuasi tersimpan
                    di perangkat dan tetap terbuka saat mode pesawat.
                  </p>
                </div>
                <Link
                  href="/rencana"
                  className="text-sm font-bold text-[var(--brand)] hover:underline inline-flex items-center gap-1"
                >
                  <span>Buka Rencana Siaga</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Cell 3: Cool Slate Surface (5 cols) */}
            <div className="lg:col-span-5 rounded-2xl p-6 sm:p-7 border border-[var(--border)] bg-[var(--surface-subtle)] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--brand)] flex items-center justify-center">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-extrabold text-[var(--text)]">
                  Peta Zona Bahaya & Titik Evakuasi BPBD
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  Pantau radius bahaya gunung api, gempa bumi terbaru, serta kapasitas dan fasilitas
                  shelter terdekat lengkap dengan tampilan daftar untuk aksesibilitas pembaca layar.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--text)]">Data posko terkurasi</span>
                <Link href="/peta" className="font-bold text-[var(--brand)] hover:underline">
                  Buka Peta ›
                </Link>
              </div>
            </div>

            {/* Cell 4: Crisp White Surface with Channel Breakdown (7 cols) */}
            <div className="lg:col-span-7 rounded-2xl p-6 sm:p-7 border border-[var(--border)] bg-[var(--surface)] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-11 w-11 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                    <BellRing className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="h-11 w-11 rounded-xl bg-[var(--surface-subtle)] text-[var(--text)] flex items-center justify-center">
                    <Bot className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <h3 className="text-xl font-extrabold text-[var(--text)]">
                  Peringatan Kenaikan Level, Bot Telegram & Mode Komunitas
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-[60ch]">
                  Notifikasi push dikirim saat level naik menggunakan geohash area kasar agar privasi
                  lokasi rumah terjaga. Warga tanpa aplikasi tetap dapat mengecek lewat bot Telegram
                  dan relawan dapat membagikan laporan situasi ke grup WhatsApp RT/RW.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[var(--border)] text-xs">
                <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                  <p className="font-bold text-[var(--text)]">Bot Telegram</p>
                  <p className="text-[var(--text-muted)] mt-0.5 font-mono">/status semeru</p>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                  <p className="font-bold text-[var(--text)]">Mode Simulasi</p>
                  <p className="text-[var(--text-muted)] mt-0.5">Uji kenaikan level untuk demo</p>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                  <p className="font-bold text-[var(--text)]">Privasi UU PDP</p>
                  <p className="text-[var(--text-muted)] mt-0.5">Hapus semua data 1 klik</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: 3-STEP HORIZONTAL EDITORIAL TIMELINE (No cards, hairline top dividers) */}
      <section id="cara-kerja" className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] leading-tight">
              Siap siaga dalam kurang dari 60 detik.
            </h2>
            <p className="mt-3 text-base text-[var(--text-muted)]">
              Tanpa registrasi rumit dan dapat dilewati kapan saja.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {[
              {
                num: '01',
                title: 'Pilih Lokasi di Perangkat',
                desc: 'Aktifkan GPS atau pilih wilayah secara manual. Koordinat presisi rumah Anda hanya disimpan secara lokal.',
              },
              {
                num: '02',
                title: 'Sesuaikan Profil Keluarga',
                desc: 'Catat jumlah anggota, lansia, anak, kebutuhan disabilitas, dan kendaraan agar panduan langsung relevan.',
              },
              {
                num: '03',
                title: 'Terima Panduan & Simpan Offline',
                desc: 'Pantau Kartu Aksi, simpan titik evakuasi BPBD ke rencana Anda, dan bagikan ke keluarga atau grup RT.',
              },
            ].map((step) => (
              <div key={step.num} className="pt-6 border-t-2 border-[var(--border)]">
                <span className="text-sm font-extrabold font-mono text-[var(--brand)]">
                  {step.num}
                </span>
                <h3 className="mt-2 text-xl font-extrabold text-[var(--text)]">{step.title}</h3>
                <p className="mt-2 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: TRUST & WEBSITE FOOTER */}
      <footer className="bg-[var(--surface)] border-t border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="rounded-2xl p-7 sm:p-10 bg-[var(--bg)] border border-[var(--border)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-12">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)] leading-tight">
                Cek status bahaya di sekitar rumah Anda sekarang.
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[var(--text-muted)]">
                Gratis, ringan, ramah pembaca layar, dan tetap berfungsi tanpa sinyal internet.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/beranda"
                className="tb-btn px-6 text-white text-base whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand)' }}
              >
                <span>Buka Aplikasi</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                href="/pengaturan#simulasi"
                className="tb-btn px-5 border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm whitespace-nowrap hover:border-[var(--brand)]"
              >
                Coba Simulasi Juri
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[var(--border)]">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <Logo size={32} />
                <span className="font-extrabold text-base text-[var(--text)]">Tangguh Bumi</span>
              </div>
              <p className="text-sm text-[var(--text-muted)] max-w-[44ch] leading-relaxed">
                Lapisan aksi personal berbasis data resmi MAGMA Indonesia PVMBG, Badan Geologi,
                Kementerian ESDM. Pelengkap kesiapsiagaan warga, bukan pengganti peringatan resmi
                pemerintah.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2 text-sm">
              <p className="font-extrabold text-[var(--text)]">Aplikasi Web</p>
              <ul className="space-y-1.5 text-[var(--text-muted)]">
                <li>
                  <Link href="/beranda" className="hover:text-[var(--brand)]">
                    Status Saya
                  </Link>
                </li>
                <li>
                  <Link href="/peta" className="hover:text-[var(--brand)]">
                    Peta Bahaya & Shelter
                  </Link>
                </li>
                <li>
                  <Link href="/rencana" className="hover:text-[var(--brand)]">
                    Rencana & Tas Siaga
                  </Link>
                </li>
                <li>
                  <Link href="/belajar" className="hover:text-[var(--brand)]">
                    Belajar & Kuis
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2 text-sm">
              <p className="font-extrabold text-[var(--text)]">Transparansi & Sumber Resmi</p>
              <ul className="space-y-1.5 text-[var(--text-muted)]">
                <li className="flex items-center gap-2">
                  <Mountain className="h-4 w-4 text-[var(--brand)] shrink-0" aria-hidden="true" />
                  <a
                    href="https://magma.esdm.go.id"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--brand)]"
                  >
                    MAGMA Indonesia · PVMBG
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[var(--brand)] shrink-0" aria-hidden="true" />
                  <Link href="/pengaturan" className="hover:text-[var(--brand)]">
                    Pengaturan Privasi & Hapus Data Lokal
                  </Link>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--brand)] shrink-0" aria-hidden="true" />
                  <span>MAGMA API Hackathon 2026</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span>Tangguh Bumi · Dari data teknis, jadi langkah nyata.</span>
            <span>Selalu ikuti arahan resmi PVMBG, BMKG, dan BPBD setempat.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
