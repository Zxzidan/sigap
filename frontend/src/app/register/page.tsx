'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Megaphone,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useApp } from '@/components/AppProvider';
import { ApiError } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'warga' | 'relawan'>('warga');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedPrivacy, setAgreedPrivacy] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!agreedPrivacy) {
      setErrorMessage('Mohon setujui kebijakan privasi UU PDP sebelum mendaftar.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        role,
        password,
        password_confirmation: passwordConfirmation,
      });
      router.push('/beranda');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setErrorMessage('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg)]">
      {/* Left Brand Editorial Panel */}
      <aside
        className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 text-white"
        style={{ backgroundColor: '#1F5F5B' }}
      >
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Logo size={38} />
            <div className="leading-tight">
              <span className="font-extrabold text-lg block">Tangguh Bumi</span>
              <span className="text-xs text-white/80">SIGAP Geohazard</span>
            </div>
          </Link>
        </div>

        <div className="space-y-6 my-auto">
          <div className="rounded-2xl overflow-hidden border border-white/15 shadow-lg">
            <img
              src="/images/evacuation-ready.jpg"
              alt="Tas siaga bencana keluarga tersusun rapi di atas meja rumah"
              className="w-full h-56 object-cover block"
            />
          </div>
          <div className="space-y-2.5">
            <h2 className="text-2xl font-extrabold leading-snug">
              Siapkan rencana keluarga sebelum status meningkat.
            </h2>
            <p className="text-sm text-white/85 leading-relaxed">
              Pilih peran Warga untuk kesiapsiagaan rumah tangga atau Relawan untuk mengakses
              ringkasan situasi cepat bagi grup warga RT/RW.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-white/15 flex items-center gap-2 text-xs text-white/80">
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Data lokasi presisi tidak dikirim ke server dan dapat dihapus kapan saja.</span>
        </div>
      </aside>

      {/* Right Register Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-between px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] inline-flex items-center gap-2 text-sm font-bold text-[var(--text)] hover:border-[var(--brand)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Halaman Utama</span>
          </Link>

          <Link href="/login" className="text-sm font-bold text-[var(--brand)] hover:underline">
            Sudah punya akun? Masuk
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-5">
            <Logo size={34} />
            <span className="font-extrabold text-base text-[var(--text)]">Tangguh Bumi</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">
            Buat Akun Tangguh Bumi
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
            Daftar gratis untuk menyimpan preferensi pemantauan dan peran siaga Anda.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 rounded-xl p-3.5 text-sm font-semibold border"
              style={{ backgroundColor: '#FEF2F2', color: '#991B1B', borderColor: '#FCA5A5' }}
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {/* Role Selector */}
            <div className="space-y-1.5">
              <span className="block text-sm font-bold text-[var(--text)]">Peran Pengguna</span>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'warga', label: 'Warga / Keluarga', desc: 'Panduan rumah tangga', Icon: Users },
                    { id: 'relawan', label: 'Relawan / Ketua RT', desc: 'Siaran grup warga', Icon: Megaphone },
                  ] as const
                ).map(({ id, label, desc, Icon }) => {
                  const active = role === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRole(id)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <Icon className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
                        {active && <Check className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />}
                      </div>
                      <p className="font-bold text-xs sm:text-sm text-[var(--text)] mt-1.5">{label}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-name" className="block text-sm font-bold text-[var(--text)]">
                Nama Lengkap
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Sari Wulandari"
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
              {fieldErrors.name && (
                <p className="text-xs font-semibold text-[#B91C1C]">{fieldErrors.name[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="block text-sm font-bold text-[var(--text)]">
                Alamat Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@contoh.id"
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
              />
              {fieldErrors.email && (
                <p className="text-xs font-semibold text-[#B91C1C]">{fieldErrors.email[0]}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="reg-password" className="block text-sm font-bold text-[var(--text)]">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 karakter"
                    className="w-full min-h-[48px] pl-3.5 pr-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 rounded-lg flex items-center justify-center text-[var(--text-muted)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-xs font-semibold text-[#B91C1C]">{fieldErrors.password[0]}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-password-confirm" className="block text-sm font-bold text-[var(--text)]">
                  Konfirmasi Sandi
                </label>
                <input
                  id="reg-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[var(--text-muted)] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreedPrivacy}
                onChange={(e) => setAgreedPrivacy(e.target.checked)}
                className="h-5 w-5 accent-[var(--brand)] shrink-0 mt-0.5"
              />
              <span>
                Saya memahami Tangguh Bumi adalah pelengkap kesiapsiagaan berbasis data MAGMA PVMBG
                dan menyetujui pengelolaan data sesuai prinsip UU PDP.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="tb-btn w-full text-white text-base disabled:opacity-60"
              style={{ backgroundColor: 'var(--brand)' }}
            >
              <span>{submitting ? 'Mendaftarkan akun...' : 'Daftar Akun'}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[var(--border)] space-y-3">
            <Link
              href="/beranda"
              className="tb-btn w-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm hover:border-[var(--brand)]"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              <span>Lewati & gunakan Mode Tamu</span>
            </Link>
            <p className="text-xs text-center text-[var(--text-muted)]">
              Sudah terdaftar?{' '}
              <Link href="/login" className="font-bold text-[var(--brand)] hover:underline">
                Masuk ke akun Anda
              </Link>
            </p>
          </div>
        </div>

        <p className="text-xs text-[var(--text-muted)] text-center lg:text-left">
          Sumber data resmi: MAGMA Indonesia · PVMBG, Kementerian ESDM.
        </p>
      </div>
    </div>
  );
}
