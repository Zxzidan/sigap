'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Megaphone,
  Minus,
  Plus,
  Save,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { ApiError } from '@/lib/api';

export default function ProfileEditPage() {
  const { user, profile, updateAccount, changePassword, updateProfile, showToast } = useApp();

  // Account form state
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [role, setRole] = useState<'warga' | 'relawan'>(user?.role ?? 'warga');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [region, setRegion] = useState(user?.region ?? '');
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountFieldErrors, setAccountFieldErrors] = useState<Record<string, string[]>>({});

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setRole(user.role);
      setPhone(user.phone ?? '');
      setRegion(user.region ?? '');
    }
  }, [user]);

  const initials = user
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('')
    : 'SG';

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError(null);
    setAccountFieldErrors({});
    setSavingAccount(true);

    try {
      await updateAccount({
        name: name.trim(),
        email: email.trim(),
        role,
        phone: phone.trim(),
        region: region.trim(),
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setAccountError(err.message);
        setAccountFieldErrors(err.fieldErrors);
      } else if (err instanceof Error) {
        setAccountError(err.message);
      } else {
        setAccountError('Gagal menyimpan perubahan profil. Periksa koneksi internet Anda.');
      }
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordFieldErrors({});
    setSavingPassword(true);

    try {
      await changePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      if (err instanceof ApiError) {
        setPasswordError(err.message);
        setPasswordFieldErrors(err.fieldErrors);
      } else if (err instanceof Error) {
        setPasswordError(err.message);
      } else {
        setPasswordError('Gagal memperbarui kata sandi. Periksa koneksi internet Anda.');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-4">
          <div
            className="h-16 w-16 rounded-2xl flex items-center justify-center text-xl font-extrabold text-white shadow-sm shrink-0"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            {user ? initials : <User className="h-7 w-7" />}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">
              Edit Profil
            </h1>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">
              {user
                ? `${user.name} · ${user.role === 'relawan' ? 'Relawan / Ketua RT' : 'Warga / Keluarga'}`
                : 'Mode Tamu · Kelola profil siaga keluarga lokal atau masuk untuk menyinkronkan akun'}
            </p>
          </div>
        </div>

        {user && (
          <span className="self-start sm:self-auto px-3.5 py-1.5 rounded-full text-xs font-bold bg-[var(--brand-soft)] text-[var(--brand)] border border-[var(--brand)]/25">
            Akun Terverifikasi · {user.email}
          </span>
        )}
      </header>

      {/* SECTION 1: INFORMASI AKUN (SERVER SYNC) */}
      <section className="tb-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[var(--text)]">Informasi Akun Pengguna</h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Perbarui nama, email, peran siaga, nomor kontak, dan wilayah domisili akun Anda.
            </p>
          </div>
        </div>

        {!user ? (
          <div className="rounded-2xl p-6 bg-[var(--surface-subtle)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-bold text-base text-[var(--text)]">Anda sedang dalam Mode Tamu</p>
              <p className="text-sm text-[var(--text-muted)] max-w-[52ch]">
                Masuk atau daftar akun SIGAP untuk mengubah data akun dan kata sandi. Profil Siaga
                Rumah Tangga di bawah tetap dapat Anda ubah tanpa login.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/login"
                className="tb-btn px-5 text-white text-sm"
                style={{ backgroundColor: 'var(--brand)' }}
              >
                <LogIn className="h-4 w-4" />
                <span>Masuk</span>
              </Link>
              <Link
                href="/register"
                className="tb-btn px-5 border border-[var(--border)] bg-[var(--surface)] text-sm"
              >
                Daftar Akun
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveAccount} className="space-y-5" noValidate>
            {accountError && (
              <div
                role="alert"
                className="rounded-xl p-4 text-sm font-semibold border"
                style={{ backgroundColor: '#FEF2F2', color: '#991B1B', borderColor: '#FCA5A5' }}
              >
                {accountError}
              </div>
            )}

            {/* Role Toggle */}
            <div className="space-y-2">
              <span className="block text-sm font-bold text-[var(--text)]">Peran Pengguna</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { id: 'warga', label: 'Warga / Keluarga', desc: 'Fokus kesiapsiagaan rumah tangga', Icon: Users },
                    { id: 'relawan', label: 'Relawan / Ketua RT', desc: 'Akses cepat siaran situasi grup WA', Icon: Megaphone },
                  ] as const
                ).map(({ id, label, desc, Icon }) => {
                  const active = role === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRole(id)}
                      className={`p-4 rounded-xl border text-left flex items-start justify-between gap-3 transition-colors ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                          : 'border-[var(--border)] bg-[var(--bg)]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Icon className="h-5 w-5 text-[var(--brand)] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-sm text-[var(--text)]">{label}</p>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">{desc}</p>
                        </div>
                      </div>
                      {active && <Check className="h-5 w-5 text-[var(--brand)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="prof-name" className="block text-sm font-bold text-[var(--text)]">
                  Nama Lengkap
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
                {accountFieldErrors.name && (
                  <p className="text-xs font-semibold text-[#B91C1C]">{accountFieldErrors.name[0]}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prof-email" className="block text-sm font-bold text-[var(--text)]">
                  Alamat Email
                </label>
                <input
                  id="prof-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
                {accountFieldErrors.email && (
                  <p className="text-xs font-semibold text-[#B91C1C]">{accountFieldErrors.email[0]}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prof-phone" className="block text-sm font-bold text-[var(--text)]">
                  Nomor HP / WhatsApp (Opsional)
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-3456-7890"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prof-region" className="block text-sm font-bold text-[var(--text)]">
                  Domisili / Kecamatan (Opsional)
                </label>
                <input
                  id="prof-region"
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="Contoh: Candipuro, Lumajang"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingAccount}
                className="tb-btn px-6 text-white text-sm disabled:opacity-60"
                style={{ backgroundColor: 'var(--brand)' }}
              >
                <Save className="h-4 w-4" />
                <span>{savingAccount ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* SECTION 2: KEAMANAN & UBAH KATA SANDI (ONLY WHEN SIGNED IN) */}
      {user && (
        <section className="tb-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[var(--text)]">Ubah Kata Sandi</h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                  Gunakan kata sandi minimal 8 karakter untuk menjaga keamanan akun Anda.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPasswords((v) => !v)}
              className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-bold inline-flex items-center gap-1.5"
            >
              {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span>{showPasswords ? 'Sembunyikan' : 'Tampilkan'}</span>
            </button>
          </div>

          <form onSubmit={handleSavePassword} className="space-y-5" noValidate>
            {passwordError && (
              <div
                role="alert"
                className="rounded-xl p-4 text-sm font-semibold border"
                style={{ backgroundColor: '#FEF2F2', color: '#991B1B', borderColor: '#FCA5A5' }}
              >
                {passwordError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="pw-current" className="block text-sm font-bold text-[var(--text)]">
                  Kata Sandi Saat Ini
                </label>
                <input
                  id="pw-current"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
                {passwordFieldErrors.current_password && (
                  <p className="text-xs font-semibold text-[#B91C1C]">
                    {passwordFieldErrors.current_password[0]}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pw-new" className="block text-sm font-bold text-[var(--text)]">
                  Kata Sandi Baru
                </label>
                <input
                  id="pw-new"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 karakter"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
                {passwordFieldErrors.password && (
                  <p className="text-xs font-semibold text-[#B91C1C]">
                    {passwordFieldErrors.password[0]}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pw-confirm" className="block text-sm font-bold text-[var(--text)]">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  id="pw-confirm"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingPassword}
                className="tb-btn px-6 border-2 border-[var(--brand)] text-[var(--brand)] bg-[var(--surface)] text-sm hover:bg-[var(--brand-soft)] disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>{savingPassword ? 'Memperbarui...' : 'Perbarui Kata Sandi'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* SECTION 3: PROFIL SIAGA RUMAH TANGGA (OFFLINE-FIRST INDEXEDDB) */}
      <section className="tb-card p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[var(--text)]">
                Profil Siaga Rumah Tangga (Offline-First)
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                Disimpan lokal di perangkat Anda untuk mempersonalisasi Kartu Aksi dan Checklist Tas
                Siaga secara otomatis.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(
            [
              { key: 'members' as const, label: 'Total Anggota Rumah', min: 1 },
              { key: 'elderly' as const, label: 'Lansia (≥ 60 tahun)', min: 0 },
              { key: 'children' as const, label: 'Anak / Balita', min: 0 },
            ] as const
          ).map((item) => (
            <div
              key={item.key}
              className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-between gap-3"
            >
              <span className="text-sm font-bold text-[var(--text)]">{item.label}</span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label={`Kurangi ${item.label}`}
                  onClick={async () => {
                    await updateProfile((prev) => ({
                      ...prev,
                      household: {
                        ...prev.household,
                        [item.key]: Math.max(item.min, prev.household[item.key] - 1),
                      },
                    }));
                    showToast({ title: 'Profil siaga keluarga diperbarui', tone: 'success' });
                  }}
                  className="h-9 w-9 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center hover:border-[var(--brand)]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center font-extrabold text-base">
                  {profile.household[item.key]}
                </span>
                <button
                  type="button"
                  aria-label={`Tambah ${item.label}`}
                  onClick={async () => {
                    await updateProfile((prev) => ({
                      ...prev,
                      household: {
                        ...prev.household,
                        [item.key]: Math.min(20, prev.household[item.key] + 1),
                      },
                    }));
                    showToast({ title: 'Profil siaga keluarga diperbarui', tone: 'success' });
                  }}
                  className="h-9 w-9 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center hover:border-[var(--brand)]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] flex items-center justify-between text-sm font-bold cursor-pointer">
            <span>Ada anggota disabilitas / butuh alat bantu</span>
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

          <label className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] flex items-center justify-between text-sm font-bold cursor-pointer">
            <span>Memiliki hewan peliharaan / ternak</span>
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

        <div className="space-y-2">
          <span className="block text-sm font-bold text-[var(--text)]">Transportasi Evakuasi</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                { id: 'none', label: 'Tanpa Kendaraan', desc: 'Koordinasi jemputan RT/BPBD' },
                { id: 'motor', label: 'Sepeda Motor', desc: 'Helm visor & masker abu' },
                { id: 'car', label: 'Mobil', desc: 'Cek BBM & jalur keluar' },
              ] as const
            ).map((v) => {
              const active = profile.household.vehicle === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() =>
                    updateProfile((prev) => ({
                      ...prev,
                      household: { ...prev.household, vehicle: v.id },
                    }))
                  }
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                      : 'border-[var(--border)] bg-[var(--bg)]'
                  }`}
                >
                  <p className="font-bold text-sm text-[var(--text)]">{v.label}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{v.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
