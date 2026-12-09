'use client';

import React, { useState } from 'react';
import {
  Bell,
  Bot,
  Eye,
  FlaskConical,
  Info,
  MapPin,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { PRESET_LOCATIONS } from '@/lib/geo';
import { sendTelegramBotPreview, subscribePush, unsubscribePush } from '@/lib/api';

export default function SettingsPage() {
  const {
    profile,
    primaryLocation,
    volcanoes,
    updateProfile,
    triggerSimulation,
    exitSimulation,
    wipeAllData,
    showToast,
  } = useApp();

  const [selectedPresetId, setSelectedPresetId] = useState(PRESET_LOCATIONS[1].id);
  const [savingSub, setSavingSub] = useState(false);
  const [simBusy, setSimBusy] = useState(false);
  const [botInput, setBotInput] = useState('/status semeru');
  const [botReply, setBotReply] = useState<string | null>(null);
  const [botLoading, setBotLoading] = useState(false);

  const handleAddLocation = async () => {
    const preset = PRESET_LOCATIONS.find((p) => p.id === selectedPresetId);
    if (!preset) return;
    if (profile.locations.some((l) => l.id === preset.id)) {
      showToast({ title: 'Lokasi tersebut sudah tersimpan', tone: 'info' });
      return;
    }
    await updateProfile((prev) => ({
      ...prev,
      locations: [...prev.locations, { ...preset, isPrimary: prev.locations.length === 0 }],
    }));
    showToast({ title: `${preset.label} ditambahkan`, tone: 'success' });
  };

  const handleSetPrimaryLocation = async (id: string) => {
    await updateProfile((prev) => ({
      ...prev,
      locations: prev.locations.map((l) => ({ ...l, isPrimary: l.id === id })),
    }));
    showToast({ title: 'Lokasi utama diperbarui', tone: 'success' });
  };

  const handleDeleteLocation = async (id: string) => {
    await updateProfile((prev) => {
      const remaining = prev.locations.filter((l) => l.id !== id);
      if (remaining.length > 0 && !remaining.some((l) => l.isPrimary)) {
        remaining[0] = { ...remaining[0], isPrimary: true };
      }
      return { ...prev, locations: remaining };
    });
  };

  const handleToggleNotification = async () => {
    setSavingSub(true);
    try {
      if (profile.notif.enabled && profile.notif.subscriptionId) {
        await unsubscribePush(profile.notif.subscriptionId).catch(() => {});
        await updateProfile((prev) => ({
          ...prev,
          notif: { ...prev.notif, enabled: false, subscriptionId: undefined },
        }));
        showToast({ title: 'Langganan notifikasi dinonaktifkan', tone: 'info' });
      } else {
        if (typeof window !== 'undefined' && 'Notification' in window) {
          await Notification.requestPermission().catch(() => {});
        }
        const res = await subscribePush({
          endpoint: `https://tangguh-bumi.local/webpush/${Date.now()}`,
          lat: primaryLocation?.lat ?? -8.1794,
          lng: primaryLocation?.lng ?? 113.0631,
          volcano_ids: profile.notif.volcanoIds,
          hazards: profile.notif.hazards,
          min_magnitude: profile.notif.minMagnitude,
          quiet_hours: profile.notif.quietHours,
        });
        await updateProfile((prev) => ({
          ...prev,
          notif: { ...prev.notif, enabled: true, subscriptionId: res.id },
        }));
        showToast({
          title: 'Notifikasi kenaikan level aktif',
          body: `Area kasar (geohash ${res.area_geohash}) disimpan. Level Awas menembus jam tenang.`,
          tone: 'success',
        });
      }
    } catch {
      showToast({
        title: 'Gagal menyimpan langganan ke server',
        body: 'Pastikan backend API sedang berjalan.',
        tone: 'warning',
      });
    } finally {
      setSavingSub(false);
    }
  };

  const handleSim = async (level: 1 | 2 | 3 | 4) => {
    setSimBusy(true);
    try {
      await triggerSimulation('semeru', level);
    } finally {
      setSimBusy(false);
    }
  };

  const handleBotTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botInput.trim()) return;
    setBotLoading(true);
    try {
      const res = await sendTelegramBotPreview(botInput.trim());
      setBotReply(res.reply_text);
    } catch {
      setBotReply('Gagal menghubungi endpoint /api/bot/telegram. Pastikan backend berjalan.');
    } finally {
      setBotLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-7">
      <header>
        <h1 className="text-2xl font-extrabold text-[var(--text)]">Pengaturan</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Lokasi, profil keluarga, notifikasi, aksesibilitas, simulasi demo, dan privasi.
        </p>
      </header>

      {/* 1. Lokasi Saya */}
      <section id="lokasi" className="tb-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-[var(--brand)]" />
          <h2 className="text-base font-extrabold">Lokasi Saya (Multi-lokasi)</h2>
        </div>
        <div className="space-y-2">
          {profile.locations.map((loc) => (
            <div
              key={loc.id}
              className="p-3 rounded-xl border border-[var(--border)] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{loc.label}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {loc.isPrimary ? 'Lokasi aktif utama' : 'Lokasi tersimpan'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!loc.isPrimary && (
                  <button
                    type="button"
                    onClick={() => handleSetPrimaryLocation(loc.id)}
                    className="min-h-[40px] px-3 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-bold"
                  >
                    Aktifkan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteLocation(loc.id)}
                  aria-label={`Hapus lokasi ${loc.label}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--border)] flex items-center justify-center text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <select
            value={selectedPresetId}
            onChange={(e) => setSelectedPresetId(e.target.value)}
            aria-label="Pilih lokasi untuk ditambahkan"
            className="flex-1 min-h-[46px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
          >
            {PRESET_LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddLocation}
            className="tb-btn px-4 text-white text-sm"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            <Plus className="h-4 w-4" /> Tambah Lokasi
          </button>
        </div>
      </section>

      {/* 2. Profil Siaga */}
      <section className="tb-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[var(--brand)]" />
          <h2 className="text-base font-extrabold">Profil Siaga Keluarga</h2>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[
            { key: 'members' as const, label: 'Anggota', min: 1 },
            { key: 'elderly' as const, label: 'Lansia', min: 0 },
            { key: 'children' as const, label: 'Anak', min: 0 },
          ].map((f) => (
            <div key={f.key} className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)]">
              <label className="block text-xs font-bold text-[var(--text-muted)] mb-1">{f.label}</label>
              <input
                type="number"
                min={f.min}
                max={20}
                value={profile.household[f.key]}
                onChange={(e) =>
                  updateProfile((prev) => ({
                    ...prev,
                    household: {
                      ...prev.household,
                      [f.key]: Math.max(f.min, Number(e.target.value) || f.min),
                    },
                  }))
                }
                className="w-full min-h-[42px] px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-bold text-base"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="p-3 rounded-xl border border-[var(--border)] flex items-center justify-between text-sm font-semibold">
            <span>Anggota disabilitas</span>
            <input
              type="checkbox"
              checked={profile.household.disability}
              onChange={(e) =>
                updateProfile((prev) => ({
                  ...prev,
                  household: { ...prev.household, disability: e.target.checked },
                }))
              }
              className="h-5 w-5 accent-[var(--brand)]"
            />
          </label>
          <label className="p-3 rounded-xl border border-[var(--border)] flex items-center justify-between text-sm font-semibold">
            <span>Hewan peliharaan</span>
            <input
              type="checkbox"
              checked={profile.household.pets}
              onChange={(e) =>
                updateProfile((prev) => ({
                  ...prev,
                  household: { ...prev.household, pets: e.target.checked },
                }))
              }
              className="h-5 w-5 accent-[var(--brand)]"
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold text-[var(--text-muted)] mb-1">Transportasi evakuasi</label>
          <select
            value={profile.household.vehicle}
            onChange={(e) =>
              updateProfile((prev) => ({
                ...prev,
                household: {
                  ...prev.household,
                  vehicle: e.target.value as 'none' | 'motor' | 'car',
                },
              }))
            }
            className="w-full min-h-[46px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
          >
            <option value="none">Tidak ada kendaraan (koordinasi jemputan)</option>
            <option value="motor">Sepeda motor</option>
            <option value="car">Mobil</option>
          </select>
        </div>
      </section>

      {/* 3. Notifikasi */}
      <section className="tb-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[var(--brand)]" />
            <h2 className="text-base font-extrabold">Notifikasi Kenaikan Level</h2>
          </div>
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              profile.notif.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-[var(--surface-subtle)] text-[var(--text-muted)]'
            }`}
          >
            {profile.notif.enabled ? 'Aktif' : 'Nonaktif'}
          </span>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Server hanya menerima geohash area kasar (5 karakter). Peringatan Level IV (Awas) tidak terpengaruh jam tenang.
        </p>

        <div className="flex flex-wrap gap-2">
          {volcanoes.slice(0, 5).map((v) => {
            const watched = profile.notif.volcanoIds.includes(v.slug);
            return (
              <button
                key={v.slug}
                type="button"
                onClick={() =>
                  updateProfile((prev) => ({
                    ...prev,
                    notif: {
                      ...prev.notif,
                      volcanoIds: watched
                        ? prev.notif.volcanoIds.filter((s) => s !== v.slug)
                        : [...prev.notif.volcanoIds, v.slug],
                    },
                  }))
                }
                className={`min-h-[38px] px-3 rounded-full text-xs font-bold border ${
                  watched
                    ? 'bg-[var(--brand)] text-white border-[var(--brand)]'
                    : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                }`}
              >
                {watched ? '✓ ' : '+ '}
                {v.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleToggleNotification}
          disabled={savingSub}
          className="tb-btn w-full text-white text-sm"
          style={{ backgroundColor: profile.notif.enabled ? '#607D8B' : 'var(--brand)' }}
        >
          {savingSub
            ? 'Menyimpan...'
            : profile.notif.enabled
            ? 'Matikan Langganan Notifikasi'
            : 'Aktifkan Notifikasi Peringatan'}
        </button>
      </section>

      {/* 4. Panel Mode Simulasi & Uji Bot Telegram (Untuk Demo Juri) */}
      <section id="simulasi" className="tb-card p-5 space-y-4 border-[#DB2777]/50">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-[#DB2777]" />
          <h2 className="text-base font-extrabold">Panel Mode Simulasi & Bot Telegram (Demo Juri)</h2>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Uji skenario perubahan status Gunung Semeru (Waspada → Siaga → Awas) secara real-time untuk melihat notifikasi dan Kartu Aksi personal.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            disabled={simBusy}
            onClick={() => handleSim(2)}
            className="min-h-[44px] rounded-xl text-xs font-bold text-[#14202B]"
            style={{ backgroundColor: '#F9A825' }}
          >
            Semeru: Waspada
          </button>
          <button
            type="button"
            disabled={simBusy}
            onClick={() => handleSim(3)}
            className="min-h-[44px] rounded-xl text-xs font-bold text-white"
            style={{ backgroundColor: '#EF6C00' }}
          >
            Semeru: Siaga
          </button>
          <button
            type="button"
            disabled={simBusy}
            onClick={() => handleSim(4)}
            className="min-h-[44px] rounded-xl text-xs font-bold text-white"
            style={{ backgroundColor: '#C62828' }}
          >
            Semeru: AWAS
          </button>
          <button
            type="button"
            disabled={simBusy}
            onClick={() => exitSimulation()}
            className="min-h-[44px] rounded-xl text-xs font-bold border border-[var(--border)] bg-[var(--surface-subtle)] inline-flex items-center justify-center gap-1"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>

        {/* Interactive Telegram Bot Tester */}
        <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Bot className="h-4 w-4 text-[#0088CC]" />
            <span>Uji Webhook Bot Telegram</span>
          </div>
          <form onSubmit={handleBotTest} className="flex gap-2">
            <input
              type="text"
              value={botInput}
              onChange={(e) => setBotInput(e.target.value)}
              placeholder="/status semeru, /gempa, atau /langganan semeru"
              className="flex-1 min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
            />
            <button
              type="submit"
              disabled={botLoading}
              className="tb-btn px-4 text-white text-xs"
              style={{ backgroundColor: '#0088CC' }}
            >
              <Send className="h-4 w-4" /> Kirim
            </button>
          </form>
          {botReply && (
            <pre className="whitespace-pre-wrap font-sans text-xs p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] leading-relaxed">
              {botReply}
            </pre>
          )}
        </div>
      </section>

      {/* 5. Bahasa & Aksesibilitas */}
      <section className="tb-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-[var(--brand)]" />
          <h2 className="text-base font-extrabold">Bahasa & Aksesibilitas (WCAG AA)</h2>
        </div>

        {[
          { key: 'largeText' as const, label: 'Mode Teks Besar (skala × 1,25)' },
          { key: 'highContrast' as const, label: 'Mode Kontras Tinggi' },
          { key: 'darkMode' as const, label: 'Tema Gelap (hemat daya malam hari)' },
        ].map((item) => (
          <label
            key={item.key}
            className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[var(--border)] flex items-center justify-between text-sm font-semibold cursor-pointer"
          >
            <span>{item.label}</span>
            <input
              type="checkbox"
              checked={profile.accessibility[item.key]}
              onChange={(e) =>
                updateProfile((prev) => ({
                  ...prev,
                  accessibility: { ...prev.accessibility, [item.key]: e.target.checked },
                }))
              }
              className="h-5 w-5 accent-[var(--brand)]"
            />
          </label>
        ))}

        <div>
          <label className="block text-xs font-bold text-[var(--text-muted)] mb-1">Bahasa tampilan</label>
          <select
            value={profile.accessibility.language}
            onChange={(e) =>
              updateProfile((prev) => ({
                ...prev,
                accessibility: {
                  ...prev.accessibility,
                  language: e.target.value as 'id' | 'jv' | 'su',
                },
              }))
            }
            className="w-full min-h-[46px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
          >
            <option value="id">Bahasa Indonesia (Utama)</option>
            <option value="jv">Basa Jawa (Pratinjau i18n)</option>
            <option value="su">Basa Sunda (Pratinjau i18n)</option>
          </select>
        </div>
      </section>

      {/* 6. Data & Privasi + Tentang */}
      <section className="tb-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--brand)]" />
          <h2 className="text-base font-extrabold">Data & Privasi (UU PDP)</h2>
        </div>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
          Lokasi presisi, profil keluarga, rencana evakuasi, dan checklist Anda disimpan lokal di perangkat (IndexedDB). Anda dapat menghapus seluruh data lokal kapan saja.
        </p>
        <button
          type="button"
          onClick={wipeAllData}
          className="tb-btn w-full border border-rose-600 text-rose-700 bg-rose-50 text-sm"
        >
          <Trash2 className="h-4 w-4" /> Hapus Semua Data Lokal & Reset Onboarding
        </button>
      </section>

      <section className="tb-card p-5 space-y-2 text-xs sm:text-sm text-[var(--text-muted)]">
        <div className="flex items-center gap-2 text-[var(--text)] font-extrabold text-base">
          <Info className="h-5 w-5 text-[var(--brand)]" />
          <h2>Tentang SIGAP & Sumber Data</h2>
        </div>
        <p>
          <strong>SIGAP (Sistem Informasi Geohazard & Aksi Personal)</strong> adalah lapisan aksi personal di atas data resmi{' '}
          <strong>MAGMA Indonesia · PVMBG, Badan Geologi, Kementerian ESDM</strong>. Aplikasi ini tidak menerbitkan peringatan resmi dan berfungsi sebagai pelengkap kesiapsiagaan warga.
        </p>
      </section>
    </div>
  );
}
