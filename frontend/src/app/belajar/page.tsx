'use client';

import React, { useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';

const QUIZ_QUESTIONS = [
  {
    q: 'Gunung Semeru naik ke Level III (Siaga). Apa langkah utama warga yang tinggal dekat lereng?',
    options: [
      'Abaikan karena belum Level IV',
      'Siapkan tas siaga, sepakati titik kumpul, dan bersiap evakuasi mengikuti BPBD',
      'Mendekati sungai aliran lahar untuk merekam video',
    ],
    answer: 1,
    explanation: 'Pada Level III (Siaga), aktivitas mengarah ke potensi erupsi berbahaya sehingga warga harus siap evakuasi dan melengkapi tas siaga.',
  },
  {
    q: 'Apa arti kode VONA pada laporan gunung api MAGMA PVMBG?',
    options: [
      'Peringatan abu vulkanik khusus keselamatan penerbangan (Volcano Observatory Notice for Aviation)',
      'Jadwal hujan abu bulanan',
      'Nama alat pengukur curah hujan',
    ],
    answer: 0,
    explanation: 'VONA (Volcano Observatory Notice for Aviation) menginformasikan tinggi dan arah kolom abu dengan warna GREEN, YELLOW, ORANGE, atau RED.',
  },
  {
    q: 'Apa tindakan pertama yang paling aman saat guncangan gempa bumi kuat terjadi di dalam rumah?',
    options: [
      'Langsung naik lift ke lantai dasar',
      'Merunduk, berlindung di bawah meja kokoh, dan bertahan hingga guncangan berhenti',
      'Berdiri di dekat jendela kaca besar',
    ],
    answer: 1,
    explanation: 'Teknik Drop, Cover, Hold On (Merunduk, Berlindung, Bertahan) melindungi kepala dari reruntuhan sebelum keluar ke ruang terbuka.',
  },
];

export default function LearnPage() {
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const score = QUIZ_QUESTIONS.reduce(
    (acc, item, idx) => (answers[idx] === item.answer ? acc + 1 : acc),
    0
  );

  return (
    <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-7">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-[var(--brand)] text-xs font-bold uppercase tracking-wider">
          <BookOpen className="h-4 w-4" />
          <span>Edukasi Kebencanaan · Tersedia Offline</span>
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--text)]">Belajar Istilah & Langkah Aman</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Pahami arti level gunung api, VONA, KRB, dan tindakan gempa dalam bahasa sederhana.
        </p>
      </header>

      {/* 4 Level Gunung Api */}
      <section className="tb-card p-5 space-y-3.5">
        <h2 className="text-lg font-extrabold">Arti 4 Level Gunung Api (PVMBG)</h2>
        <div className="space-y-3">
          {[
            {
              level: 1 as const,
              title: 'Level I — Normal',
              meaning: 'Aktivitas vulkanik berada di batas latar belakang, tidak ada indikasi erupsi dekat.',
              action: 'Susun rencana keluarga dan lengkapi tas siaga dengan tenang.',
            },
            {
              level: 2 as const,
              title: 'Level II — Waspada',
              meaning: 'Aktivitas mulai meningkat di atas normal (kegempaan/hembusan).',
              action: 'Hindari radius terlarang PVMBG dan aktifkan notifikasi kenaikan status.',
            },
            {
              level: 3 as const,
              title: 'Level III — Siaga',
              meaning: 'Aktivitas meningkat intensif; potensi erupsi berbahaya semakin dekat.',
              action: 'Bersiap evakuasi, siagakan tas siaga di dekat pintu, pantau instruksi BPBD.',
            },
            {
              level: 4 as const,
              title: 'Level IV — Awas',
              meaning: 'Erupsi besar sedang berlangsung atau dapat terjadi sewaktu-waktu.',
              action: 'Segera evakuasi dari zona bahaya menuju posko resmi BPBD.',
            },
          ].map((item) => (
            <div key={item.level} className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-1.5">
              <StatusBadge level={item.level} label={item.title} size="sm" />
              <p className="text-sm text-[var(--text)]">{item.meaning}</p>
              <p className="text-xs font-bold text-[var(--brand)]">Langkah: {item.action}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Istilah: VONA & KRB */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <article className="tb-card p-5 space-y-2">
          <h2 className="text-base font-extrabold">Apa itu VONA?</h2>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            <strong>Volcano Observatory Notice for Aviation</strong> adalah laporan resmi PVMBG tentang abu vulkanik bagi penerbangan (kode warna GREEN, YELLOW, ORANGE, RED). Bila kode ORANGE/RED, warga sekitar lereng juga perlu menyiapkan masker abu.
          </p>
        </article>
        <article className="tb-card p-5 space-y-2">
          <h2 className="text-base font-extrabold">Kenapa ada Zona Terlarang (KRB)?</h2>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            <strong>Kawasan Rawan Bencana (KRB)</strong> memetakan wilayah berisiko awan panas guguran, lontaran batu pijar, dan aliran lahar hujan. Awan panas meluncur sangat cepat sehingga zona ini harus dikosongkan sebelum letusan terjadi.
          </p>
        </article>
      </section>

      {/* Gempa & Tsunami */}
      <section className="tb-card p-5 space-y-2.5">
        <h2 className="text-base font-extrabold">Apa yang dilakukan saat Gempa & Potensi Tsunami?</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text)] leading-relaxed">
          <li><strong>Saat guncangan:</strong> Merunduk, Berlindung di bawah meja kuat, Bertahan (jauhi kaca & lemari).</li>
          <li><strong>Sesudah guncangan:</strong> Keluar ke lapangan terbuka lewat tangga darurat; matikan kompor/gas bila aman.</li>
          <li><strong>Di pesisir (20-20-20):</strong> Bila gempa terasa kuat lebih dari 20 detik, segera menuju tempat tinggi (≥20 meter) tanpa menunggu sirine.</li>
        </ul>
      </section>

      {/* Interactive Quiz */}
      <section className="tb-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[var(--brand)]" />
            <h2 className="text-base font-extrabold">Kuis Singkat Pemahaman</h2>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
            Skor: {score}/{QUIZ_QUESTIONS.length}
          </span>
        </div>

        <div className="space-y-4">
          {QUIZ_QUESTIONS.map((item, qIdx) => {
            const chosen = answers[qIdx];
            const isAnswered = chosen !== undefined;
            return (
              <div key={qIdx} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] space-y-2.5">
                <p className="font-bold text-sm">
                  {qIdx + 1}. {item.q}
                </p>
                <div className="space-y-2">
                  {item.options.map((opt, oIdx) => {
                    const isSelected = chosen === oIdx;
                    const isCorrect = oIdx === item.answer;
                    let border = 'var(--border)';
                    if (isAnswered && isCorrect) border = '#2E7D32';
                    else if (isAnswered && isSelected && !isCorrect) border = '#C62828';

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm bg-[var(--surface)] flex items-center justify-between gap-2"
                        style={{ borderColor: border, borderWidth: isSelected || (isAnswered && isCorrect) ? '2px' : '1px' }}
                      >
                        <span>{opt}</span>
                        {isAnswered && isCorrect && <CheckCircle2 className="h-4 w-4 text-[#2E7D32] shrink-0" />}
                        {isAnswered && isSelected && !isCorrect && <XCircle className="h-4 w-4 text-[#C62828] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {isAnswered && (
                  <p className="text-xs text-[var(--text-muted)] pt-1">{item.explanation}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
