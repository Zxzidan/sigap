'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  Bot,
  MapPin,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { PublicPageShell } from '@/components/PublicPageShell';

export default function FiturPage() {
  return (
    <PublicPageShell>
      <section className="py-16 lg:py-24 bg-[var(--surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand)] mb-2">
              Fitur Utama
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] leading-tight">
              Keunggulan utama untuk warga dan relawan.
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div
              className="lg:col-span-7 rounded-2xl p-7 sm:p-8 text-white flex flex-col justify-between min-h-[280px]"
              style={{ backgroundColor: '#1F5F5B' }}
            >
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-extrabold leading-snug">
                  Tindakan Kritis Tervalidasi, Ringkasan AI Berpagar Ketat
                </h2>
                <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-[58ch] text-justify">
                  Panduan evakuasi tidak pernah dikarang bebas oleh AI. LLM hanya menyederhanakan
                  teks laporan resmi PVMBG menjadi bahasa awam dengan pemeriksaan otomatis terhadap
                  angka dan nama tempat.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 text-xs font-bold">
                <span className="px-3 py-1.5 rounded-full bg-white/15">Sumber resmi selalu menang</span>
                <span className="px-3 py-1.5 rounded-full bg-white/15">Mode suara TTS &amp; Teks Besar</span>
                <span className="px-3 py-1.5 rounded-full bg-white/15">Kontras WCAG AA</span>
              </div>
            </div>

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
                  <h2 className="text-xl font-extrabold text-[var(--text)]">
                    Checklist Tas Siaga &amp; Rencana Keluarga
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed text-justify">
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

            <div className="lg:col-span-5 rounded-2xl p-6 sm:p-7 border border-[var(--border)] bg-[var(--surface-subtle)] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--brand)] flex items-center justify-center">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-extrabold text-[var(--text)]">
                  Peta Zona Bahaya &amp; Titik Evakuasi BPBD
                </h2>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed text-justify">
                  Pantau radius bahaya gunung api, gempa bumi terbaru, serta kapasitas dan fasilitas
                  shelter terdekat lengkap dengan tampilan daftar aksesibel.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--text)]">Data posko terkurasi</span>
                <Link href="/peta" className="font-bold text-[var(--brand)] hover:underline">
                  Buka Peta ›
                </Link>
              </div>
            </div>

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
                <h2 className="text-xl font-extrabold text-[var(--text)]">
                  Peringatan Kenaikan Level, Bot Telegram &amp; Mode Komunitas
                </h2>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-[60ch] text-justify">
                  Notifikasi push dikirim saat level naik menggunakan geohash area kasar agar privasi
                  lokasi rumah terjaga. Relawan juga bisa membagikan ringkasan situasi ke grup
                  WhatsApp RT/RW dalam satu ketukan.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[var(--border)] text-xs">
                <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                  <p className="font-bold text-[var(--text)]">Bot Telegram</p>
                  <p className="text-[var(--text-muted)] mt-0.5 font-mono">/status semeru</p>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                  <p className="font-bold text-[var(--text)]">Akun Warga &amp; Relawan</p>
                  <p className="text-[var(--text-muted)] mt-0.5">Masuk atau gunakan Mode Tamu</p>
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
    </PublicPageShell>
  );
}
