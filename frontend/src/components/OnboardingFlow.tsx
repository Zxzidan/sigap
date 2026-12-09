'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Car,
  Check,
  LocateFixed,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Users,
  Bike,
  Footprints,
  Phone,
} from 'lucide-react';
import { Logo } from './Logo';
import { useApp } from './AppProvider';
import { PRESET_LOCATIONS } from '@/lib/geo';
import type { HouseholdProfile, SavedLocation } from '@/lib/types';

const ONBOARDING_SLIDES = [
  {
    title: 'Tahu apa yang terjadi',
    body: 'Data resmi MAGMA PVMBG (gunung api, VONA, gempa bumi) diperbarui berkala dan diterjemahkan ke bahasa sederhana.',
    cta: 'Lanjut',
  },
  {
    title: 'Tahu apa yang harus dilakukan',
    body: 'Panduan tindakan nyata sesuai jarak rumah, jumlah anggota keluarga, lansia, anak, dan transportasi Anda.',
    cta: 'Lanjut',
  },
  {
    title: 'Data Anda tetap milik Anda',
    body: 'Lokasi presisi dan profil keluarga disimpan di perangkat (offline-first). Dapat dilihat tanpa internet dan dihapus kapan saja.',
    cta: 'Mulai',
  },
];

export function OnboardingFlow() {
  const { profile, updateProfile, showToast } = useApp();
  const [phase, setPhase] = useState<'splash' | 'slides' | 'location' | 'profile'>('splash');
  const [slideIdx, setSlideIdx] = useState(0);
  const [profileStep, setProfileStep] = useState<1 | 2 | 3>(1);
  const [selectedLocation, setSelectedLocation] = useState<SavedLocation>(PRESET_LOCATIONS[0]);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [household, setHousehold] = useState<HouseholdProfile>(profile.household);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  // S-01 Splash <= 1.2s
  useEffect(() => {
    const timer = window.setTimeout(() => setPhase('slides'), 1100);
    return () => window.clearTimeout(timer);
  }, []);

  const finishOnboarding = async (loc?: SavedLocation, includeProfile = true) => {
    const chosenLoc = loc ?? selectedLocation;
    const contacts = [...profile.emergencyContacts];
    if (includeProfile && contactName.trim() && contactPhone.trim()) {
      contacts.unshift({
        name: contactName.trim(),
        phone: contactPhone.trim(),
        relation: 'Keluarga',
      });
    }

    await updateProfile((prev) => ({
      ...prev,
      onboarded: true,
      locations: [{ ...chosenLoc, isPrimary: true }],
      household: includeProfile ? household : prev.household,
      emergencyContacts: contacts,
    }));
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Perangkat tidak mendukung GPS. Silakan pilih lokasi manual di bawah.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setSelectedLocation({
          id: 'gps-home',
          label: `Lokasi GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          isPrimary: true,
        });
        showToast({ title: 'Lokasi GPS berhasil dideteksi di perangkat', tone: 'success' });
        setPhase('profile');
      },
      () => {
        setLocating(false);
        setLocationError('Izin lokasi ditolak. Pilih wilayah Anda secara manual di bawah ini.');
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  if (phase === 'splash') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[var(--bg)]">
        <Logo size={72} />
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[var(--text)]">Tangguh Bumi</h1>
        <p className="mt-2 text-base text-[var(--text-muted)]">Dari data teknis, jadi langkah nyata.</p>
      </div>
    );
  }

  if (phase === 'slides') {
    const slide = ONBOARDING_SLIDES[slideIdx];
    return (
      <div className="min-h-screen flex flex-col justify-between p-6 max-w-md mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo size={32} />
            <span className="font-bold text-sm text-[var(--text)]">Tangguh Bumi</span>
          </div>
          <button
            type="button"
            onClick={() => finishOnboarding(PRESET_LOCATIONS[0], false)}
            className="min-h-[44px] px-3 text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            Lewati
          </button>
        </div>

        <div className="my-auto py-8">
          <div className="h-14 w-14 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center mb-6">
            {slideIdx === 0 && <ShieldCheck className="h-7 w-7" />}
            {slideIdx === 1 && <Users className="h-7 w-7" />}
            {slideIdx === 2 && <Lock className="h-7 w-7" />}
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand)] mb-2">
            Langkah {slideIdx + 1} dari 3
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)] leading-tight">
            {slide.title}
          </h1>
          <p className="mt-3 text-base text-[var(--text-muted)] leading-relaxed">{slide.body}</p>
        </div>

        <div>
          <div className="flex items-center justify-center gap-2 mb-5">
            {ONBOARDING_SLIDES.map((_, idx) => (
              <span
                key={idx}
                className="h-2 rounded-full transition-all"
                style={{
                  width: idx === slideIdx ? 28 : 8,
                  backgroundColor: idx === slideIdx ? 'var(--brand)' : 'var(--border)',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (slideIdx < ONBOARDING_SLIDES.length - 1) {
                setSlideIdx((i) => i + 1);
              } else {
                setPhase('location');
              }
            }}
            className="tb-btn w-full text-white text-base"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            <span>{slide.cta}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'location') {
    return (
      <div className="min-h-screen flex flex-col justify-between p-6 max-w-md mx-auto">
        <div>
          <div className="flex items-center justify-between mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
              Atur Lokasi
            </span>
            <button
              type="button"
              onClick={() => finishOnboarding(PRESET_LOCATIONS[0], false)}
              className="min-h-[44px] px-2 text-sm font-semibold text-[var(--text-muted)]"
            >
              Lewati
            </button>
          </div>

          <div className="h-14 w-14 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center mb-4">
            <MapPin className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text)]">Di mana Anda berada?</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
            Kami cek jarak bahaya gunung api dan gempa di sekitar Anda. Lokasi presisi disimpan hanya di perangkat Anda.
          </p>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="tb-btn w-full mt-5 text-white text-base"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            <LocateFixed className="h-5 w-5" />
            <span>{locating ? 'Mendeteksi lokasi...' : 'Gunakan lokasi saya (GPS)'}</span>
          </button>

          {locationError && (
            <p className="mt-3 text-xs font-medium rounded-xl p-3 bg-amber-50 text-amber-900 border border-amber-300">
              {locationError}
            </p>
          )}

          <p className="mt-6 mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Atau pilih wilayah manual
          </p>
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {PRESET_LOCATIONS.map((loc) => {
              const active = selectedLocation.id === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedLocation(loc)}
                  className={`w-full min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] font-bold'
                      : 'border-[var(--border)] bg-[var(--surface)]'
                  }`}
                >
                  <span className="text-sm text-[var(--text)]">{loc.label}</span>
                  {active && <Check className="h-4 w-4 text-[var(--brand)] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPhase('profile')}
          className="tb-btn w-full mt-5 border-2 border-[var(--brand)] text-[var(--brand)] bg-[var(--surface)] text-base"
        >
          <span>Lanjut dengan lokasi terpilih</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    );
  }

  // S-04 Profil Siaga (3-step ProfileStepper)
  return (
    <div className="min-h-screen flex flex-col justify-between p-6 max-w-md mx-auto">
      <div>
        <div className="flex items-center justify-between mb-5">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
            Profil Siaga · Langkah {profileStep}/3
          </span>
          <button
            type="button"
            onClick={() => finishOnboarding(selectedLocation, false)}
            className="min-h-[44px] px-2 text-sm font-semibold text-[var(--text-muted)]"
          >
            Lewati
          </button>
        </div>

        {profileStep === 1 && (
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text)]">Siapa saja di rumah?</h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Membantu kami menyesuaikan daftar tas siaga dan langkah evakuasi keluarga Anda.
            </p>

            <div className="mt-5 space-y-3">
              {[
                { key: 'members' as const, label: 'Total anggota rumah', min: 1 },
                { key: 'elderly' as const, label: 'Lansia (≥ 60 tahun)', min: 0 },
                { key: 'children' as const, label: 'Anak / Balita', min: 0 },
              ].map((row) => (
                <div
                  key={row.key}
                  className="tb-card px-4 py-3 flex items-center justify-between"
                >
                  <span className="font-semibold text-sm">{row.label}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={`Kurangi ${row.label}`}
                      onClick={() =>
                        setHousehold((h) => ({ ...h, [row.key]: Math.max(row.min, h[row.key] - 1) }))
                      }
                      className="h-11 w-11 rounded-xl border border-[var(--border)] flex items-center justify-center bg-[var(--surface-subtle)]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-6 text-center font-bold text-base">{household[row.key]}</span>
                    <button
                      type="button"
                      aria-label={`Tambah ${row.label}`}
                      onClick={() =>
                        setHousehold((h) => ({ ...h, [row.key]: Math.min(20, h[row.key] + 1) }))
                      }
                      className="h-11 w-11 rounded-xl border border-[var(--border)] flex items-center justify-center bg-[var(--surface-subtle)]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              <label className="tb-card px-4 py-3.5 flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-sm">Ada anggota dengan disabilitas / butuh alat bantu?</span>
                <input
                  type="checkbox"
                  checked={household.disability}
                  onChange={(e) => setHousehold((h) => ({ ...h, disability: e.target.checked }))}
                  className="h-6 w-6 accent-[var(--brand)]"
                />
              </label>

              <label className="tb-card px-4 py-3.5 flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-sm">Memiliki hewan peliharaan / ternak?</span>
                <input
                  type="checkbox"
                  checked={household.pets}
                  onChange={(e) => setHousehold((h) => ({ ...h, pets: e.target.checked }))}
                  className="h-6 w-6 accent-[var(--brand)]"
                />
              </label>
            </div>
          </div>
        )}

        {profileStep === 2 && (
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text)]">Transportasi evakuasi</h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Pilih kendaraan utama yang tersedia di rumah bila harus segera mengungsi.
            </p>
            <div className="mt-5 space-y-3">
              {(
                [
                  { id: 'none', label: 'Tidak ada kendaraan', desc: 'Perlu koordinasi jemputan RT/BPBD', Icon: Footprints },
                  { id: 'motor', label: 'Sepeda motor', desc: 'Siapkan helm bervisor & masker abu', Icon: Bike },
                  { id: 'car', label: 'Mobil', desc: 'Cek BBM & parkir menghadap keluar', Icon: Car },
                ] as const
              ).map(({ id, label, desc, Icon }) => {
                const active = household.vehicle === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setHousehold((h) => ({ ...h, vehicle: id }))}
                    className={`w-full p-4 rounded-2xl border text-left flex items-center gap-3.5 ${
                      active
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface)]'
                    }`}
                  >
                    <div className="h-11 w-11 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--brand)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm">{label}</p>
                      <p className="text-xs text-[var(--text-muted)]">{desc}</p>
                    </div>
                    {active && <Check className="h-5 w-5 text-[var(--brand)]" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {profileStep === 3 && (
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text)]">Kontak darurat keluarga</h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Opsional. Disimpan offline di perangkat agar mudah dihubungi saat panik.
            </p>
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5" htmlFor="onb-cname">
                  Nama kontak (mis. Bapak / Ibu / Kakak)
                </label>
                <input
                  id="onb-cname"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Contoh: Pak Budi (Keluarga)"
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5" htmlFor="onb-cphone">
                  Nomor telepon / WhatsApp
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="onb-cphone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full min-h-[48px] pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-base"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex gap-2.5">
        {profileStep > 1 && (
          <button
            type="button"
            onClick={() => setProfileStep((s) => (s - 1) as 1 | 2 | 3)}
            className="tb-btn px-5 border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
          >
            Kembali
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (profileStep < 3) {
              setProfileStep((s) => (s + 1) as 1 | 2 | 3);
            } else {
              finishOnboarding(selectedLocation, true);
            }
          }}
          className="tb-btn flex-1 text-white text-base"
          style={{ backgroundColor: 'var(--brand)' }}
        >
          <span>{profileStep < 3 ? 'Lanjut' : 'Simpan & Lihat Status Saya'}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
