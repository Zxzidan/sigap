'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Phone,
  Printer,
  Share2,
  Square,
  Users,
  MapPin,
  Plus,
  Trash2,
  Megaphone,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { buildChecklistForHousehold, type ChecklistItemDef } from '@/lib/checklist';
import { db, DEFAULT_EVAC_PLAN, getEvacuationPlan, saveEvacuationPlan } from '@/lib/db';
import { fetchCommunityBrief } from '@/lib/api';
import { ShareModal } from '@/components/ShareModal';
import type { EvacuationPlan } from '@/lib/types';

export default function PlanPage() {
  const { profile, updateProfile, volcanoes, showToast } = useApp();
  const [tab, setTab] = useState<'checklist' | 'evakuasi' | 'kontak'>('checklist');
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [plan, setPlan] = useState<EvacuationPlan>(DEFAULT_EVAC_PLAN);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTitle, setShareTitle] = useState('Bagikan rencana evakuasi keluarga');
  const [shareText, setShareText] = useState('');
  const [loadingBrief, setLoadingBrief] = useState(false);

  const checklistItems = useMemo(
    () => buildChecklistForHousehold(profile.household),
    [profile.household]
  );

  useEffect(() => {
    db.checklist.toArray().then((rows) => {
      const next: Record<string, boolean> = {};
      rows.forEach((r) => {
        next[r.key] = r.checked;
      });
      setCheckedMap(next);
    });
    getEvacuationPlan().then(setPlan);
  }, []);

  const toggleChecklist = async (key: string) => {
    const nextVal = !checkedMap[key];
    setCheckedMap((prev) => ({ ...prev, [key]: nextVal }));
    await db.checklist.put({
      key,
      checked: nextVal,
      updatedAt: new Date().toISOString(),
    });
  };

  const groupedChecklist = useMemo(() => {
    const groups: Record<string, ChecklistItemDef[]> = {};
    checklistItems.forEach((item) => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [checklistItems]);

  const completedCount = checklistItems.filter((i) => checkedMap[i.key]).length;

  const handleSavePlan = async () => {
    await saveEvacuationPlan(plan);
    showToast({
      title: 'Rencana evakuasi tersimpan offline',
      body: 'Dapat dibuka kapan saja meski sinyal internet hilang.',
      tone: 'success',
    });
  };

  const handleShareFamilyPlan = () => {
    const vehicleLabel =
      profile.household.vehicle === 'car'
        ? 'Mobil'
        : profile.household.vehicle === 'motor'
        ? 'Sepeda Motor'
        : 'Koordinasi jemputan RT/BPBD';

    const text = [
      '🏠 *RENCANA EVAKUASI KELUARGA — Tangguh Bumi*',
      `Anggota rumah: ${profile.household.members} orang (${profile.household.elderly} lansia, ${profile.household.children} anak)`,
      `Kendaraan: ${vehicleLabel}`,
      '',
      `*Titik Kumpul / Shelter:*`,
      plan.meetingPoint,
      plan.savedShelterAddress ? `Alamat: ${plan.savedShelterAddress}` : '',
      '',
      `*Catatan Rute:*`,
      plan.routeNotes,
      '',
      `*Kesiapan Tas Siaga:* ${completedCount}/${checklistItems.length} item siap`,
      '*Nomor Darurat:* 112 (Nasional) · BPBD setempat',
    ]
      .filter(Boolean)
      .join('\n');

    setShareTitle('Bagikan rencana evakuasi ke keluarga');
    setShareText(text);
    setShareOpen(true);
  };

  const handleCommunityBrief = async () => {
    setLoadingBrief(true);
    const primaryVolcano = volcanoes[0]?.slug || 'semeru';
    try {
      const res = await fetchCommunityBrief(primaryVolcano);
      setShareTitle('Mode Komunitas / Relawan — Siap Bagikan ke Grup RT/RW');
      setShareText(res.data.whatsapp_text);
      setShareOpen(true);
    } catch {
      const v = volcanoes[0];
      const fallback = [
        `📢 *RINGKASAN SITUASI WARGA — ${v?.name || 'Gunung Semeru'}*`,
        `Status: ${v?.level_roman || 'Level II'} (${v?.level_label || 'Waspada'})`,
        `Titik kumpul: ${plan.meetingPoint}`,
        'Langkah: 1) Jauhi radius bahaya PVMBG. 2) Siapkan tas siaga keluarga. 3) Ikuti arahan BPBD setempat.',
        'Sumber: MAGMA Indonesia · PVMBG (data offline perangkat).',
      ].join('\n');
      setShareTitle('Mode Komunitas (Mode Offline)');
      setShareText(fallback);
      setShareOpen(true);
    } finally {
      setLoadingBrief(false);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;
    await updateProfile((prev) => ({
      ...prev,
      emergencyContacts: [
        { name: newContactName.trim(), phone: newContactPhone.trim(), relation: 'Keluarga' },
        ...prev.emergencyContacts,
      ],
    }));
    setNewContactName('');
    setNewContactPhone('');
    showToast({ title: 'Kontak darurat ditambahkan', tone: 'success' });
  };

  const handleRemoveContact = async (index: number) => {
    await updateProfile((prev) => ({
      ...prev,
      emergencyContacts: prev.emergencyContacts.filter((_, idx) => idx !== index),
    }));
  };

  return (
    <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-7">
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold text-[var(--text)]">Rencana Siaga</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Tersimpan otomatis di perangkat — tetap bisa dibuka penuh saat mode pesawat / offline.
        </p>
      </header>

      {/* 3 Tabs */}
      <div className="no-print grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)]">
        {(
          [
            { id: 'checklist', label: `Checklist (${completedCount}/${checklistItems.length})` },
            { id: 'evakuasi', label: 'Evakuasi' },
            { id: 'kontak', label: 'Kontak' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              tab === t.id
                ? 'bg-[var(--surface)] text-[var(--brand)] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CHECKLIST */}
      {tab === 'checklist' && (
        <div className="space-y-4">
          <div className="tb-card p-4 bg-[var(--brand-soft)]/70 border-[var(--brand)]/30">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
              Disesuaikan dengan Profil Keluarga Anda
            </p>
            <p className="text-sm font-semibold text-[var(--text)] mt-1">
              {profile.household.members} anggota · {profile.household.elderly} lansia ·{' '}
              {profile.household.children} anak
              {profile.household.disability ? ' · kebutuhan disabilitas' : ''}
              {profile.household.pets ? ' · hewan peliharaan' : ''}
            </p>
          </div>

          {Object.entries(groupedChecklist).map(([category, items]) => (
            <section key={category} className="tb-card overflow-hidden">
              <div className="px-4 py-2.5 bg-[var(--surface-subtle)] border-b border-[var(--border)] font-bold text-sm">
                {category}
              </div>
              <div>
                {items.map((item) => {
                  const checked = Boolean(checkedMap[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleChecklist(item.key)}
                      role="checkbox"
                      aria-checked={checked}
                      className="w-full min-h-[56px] px-4 py-3 text-left flex items-start gap-3 border-b last:border-b-0 border-[var(--border)] hover:bg-[var(--surface-subtle)]/50"
                    >
                      {checked ? (
                        <CheckSquare className="h-5 w-5 text-[#2E7D32] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-5 w-5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-semibold leading-snug ${
                            checked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text)]'
                          }`}
                        >
                          {item.label}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-bold text-[var(--brand)]">{item.quantity}</span>
                          {item.priority === 'personal' && (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                              Khusus profil Anda
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 2: EVAKUASI */}
      {tab === 'evakuasi' && (
        <div className="space-y-4">
          <div className="tb-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[var(--brand)]" />
              <h2 className="text-base font-extrabold">Titik Kumpul & Rute Keluarga</h2>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5" htmlFor="plan-meeting">
                Titik kumpul utama / posko tujuan
              </label>
              <input
                id="plan-meeting"
                type="text"
                value={plan.meetingPoint}
                onChange={(e) => setPlan({ ...plan, meetingPoint: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
              />
              {plan.savedShelterAddress && (
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Alamat tersimpan dari peta: {plan.savedShelterAddress}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5" htmlFor="plan-route">
                Catatan rute aman & pembagian tugas keluarga
              </label>
              <textarea
                id="plan-route"
                rows={3}
                value={plan.routeNotes}
                onChange={(e) => setPlan({ ...plan, routeNotes: e.target.value })}
                className="w-full p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
              />
            </div>

            <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleSavePlan}
                className="tb-btn text-white text-sm"
                style={{ backgroundColor: 'var(--brand)' }}
              >
                Simpan Offline
              </button>
              <button
                type="button"
                onClick={handleShareFamilyPlan}
                className="tb-btn border border-[var(--border)] bg-[var(--surface-subtle)] text-sm"
              >
                <Share2 className="h-4 w-4" /> Bagikan Keluarga
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="tb-btn border border-[var(--border)] bg-[var(--surface)] text-sm"
              >
                <Printer className="h-4 w-4" /> Cetak / PDF
              </button>
            </div>
          </div>

          {/* Mode Komunitas / Relawan */}
          <div className="no-print tb-card p-5 space-y-3 border-[var(--brand)]/40">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                <Megaphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold">Mode Komunitas / Relawan</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Buat ringkasan situasi otomatis untuk dibagikan ke grup WhatsApp RT/RW.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCommunityBrief}
              disabled={loadingBrief}
              className="tb-btn w-full text-white text-sm"
              style={{ backgroundColor: '#1E8E3E' }}
            >
              <Users className="h-4 w-4" />
              <span>{loadingBrief ? 'Menyiapkan laporan...' : 'Buat Laporan Situasi Grup WhatsApp'}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: KONTAK DARURAT */}
      {tab === 'kontak' && (
        <div className="space-y-4">
          {/* Official Emergency Numbers */}
          <section className="tb-card overflow-hidden">
            <div className="px-4 py-2.5 bg-[var(--surface-subtle)] border-b border-[var(--border)] font-bold text-sm">
              Layanan Darurat Resmi
            </div>
            {[
              { name: 'Nomor Darurat Nasional', phone: '112', desc: 'Bebas pulsa 24 jam' },
              { name: 'BASARNAS (SAR)', phone: '115', desc: 'Evakuasi & penyelamatan' },
              { name: 'Ambulans / Kemenkes', phone: '119', desc: 'Darurat medis' },
              { name: 'BPBD Kab. Lumajang (Area Semeru)', phone: '0334-882749', desc: 'Posko BPBD' },
            ].map((item) => (
              <div
                key={item.phone}
                className="px-4 py-3 flex items-center justify-between gap-3 border-b last:border-b-0 border-[var(--border)]"
              >
                <div>
                  <p className="font-bold text-sm">{item.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">{item.desc}</p>
                </div>
                <a
                  href={`tel:${item.phone}`}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[var(--brand)] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Phone className="h-3.5 w-3.5" /> {item.phone}
                </a>
              </div>
            ))}
          </section>

          {/* Family Contacts */}
          <section className="tb-card p-4 space-y-3">
            <h2 className="font-bold text-sm">Kontak Keluarga Tersimpan (Offline)</h2>
            {profile.emergencyContacts.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Belum ada kontak keluarga ditambahkan.</p>
            ) : (
              <div className="space-y-2">
                {profile.emergencyContacts.map((c, idx) => (
                  <div
                    key={`${c.phone}-${idx}`}
                    className="p-3 rounded-xl border border-[var(--border)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-sm">{c.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{c.phone}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${c.phone}`}
                        className="min-h-[44px] px-3 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Phone className="h-3.5 w-3.5" /> Hubungi
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveContact(idx)}
                        aria-label={`Hapus kontak ${c.name}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border)] flex items-center justify-center text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddContact} className="pt-2 border-t border-[var(--border)] space-y-2.5">
              <p className="text-xs font-bold text-[var(--text-muted)]">Tambah kontak baru</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder="Nama (mis. Ibu / Ketua RT)"
                  className="min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
                />
                <input
                  type="tel"
                  value={newContactPhone}
                  onChange={(e) => setNewContactPhone(e.target.value)}
                  placeholder="Nomor HP / WA"
                  className="min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm"
                />
              </div>
              <button
                type="submit"
                className="tb-btn w-full border border-[var(--brand)] text-[var(--brand)] text-sm"
              >
                <Plus className="h-4 w-4" /> Tambah Kontak Darurat
              </button>
            </form>
          </section>
        </div>
      )}

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={shareTitle}
        text={shareText}
      />
    </div>
  );
}
