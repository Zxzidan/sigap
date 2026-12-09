'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useApp } from '@/components/AppProvider';
import { ApiError } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      await login(email.trim(), password);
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
        className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 text-white relative overflow-hidden"
        style={{ backgroundColor: '#1F5F5B' }}
      >
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Logo size={38} />
            <div className="leading-tight">
              <span className="font-extrabold text-lg block">Tangguh Bumi</span>
              <span className="text-xs text-white/80">SIGAP Geohazard</span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-6 my-auto">
          <div className="rounded-2xl overflow-hidden border border-white/15 shadow-lg">
            <img
              src="/images/hero-semeru.jpg"
              alt="Gunung Semeru di Jawa Timur pada pagi hari"
              className="w-full h-56 object-cover block"
            />
          </div>
          <div className="space-y-2.5">
            <h2 className="text-2xl font-extrabold leading-snug">
              Pantau bahaya geologi dengan tenang dan terarah.
            </h2>
            <p className="text-sm text-white/85 leading-relaxed">
              Masuk untuk mengelola daftar wilayah pantauan, preferensi notifikasi kenaikan level,
              dan akses cepat Mode Komunitas relawan.
            </p>
          </div>
        </div>

        <div className="relative z-10 pt-4 border-t border-white/15 flex items-center gap-2 text-xs text-white/80">
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Koordinat rumah presisi tetap disimpan lokal di perangkat Anda (UU PDP).</span>
        </div>
      </aside>

      {/* Right Auth Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-between px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] inline-flex items-center gap-2 text-sm font-bold text-[var(--text)] hover:border-[var(--brand)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Halaman Utama</span>
          </Link>

          <Link href="/register" className="text-sm font-bold text-[var(--brand)] hover:underline">
            Belum punya akun? Daftar
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <Logo size={34} />
            <span className="font-extrabold text-base text-[var(--text)]">Tangguh Bumi</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]">
            Masuk ke Tangguh Bumi
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
            Gunakan email dan kata sandi akun warga atau relawan Anda.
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

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-bold text-[var(--text)]">
                Alamat Email
              </label>
              <input
                id="login-email"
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

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-bold text-[var(--text)]">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full min-h-[48px] pl-3.5 pr-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 h-10 w-10 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs font-semibold text-[#B91C1C]">{fieldErrors.password[0]}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="tb-btn w-full text-white text-base mt-2 disabled:opacity-60"
              style={{ backgroundColor: 'var(--brand)' }}
            >
              <span>{submitting ? 'Memeriksa akun...' : 'Masuk'}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[var(--border)] space-y-3">
            <Link
              href="/beranda"
              className="tb-btn w-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm hover:border-[var(--brand)]"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              <span>Lanjut tanpa akun (Mode Tamu / Darurat)</span>
            </Link>
            <p className="text-xs text-center text-[var(--text-muted)]">
              Belum memiliki akun Tangguh Bumi?{' '}
              <Link href="/register" className="font-bold text-[var(--brand)] hover:underline">
                Daftar gratis di sini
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
