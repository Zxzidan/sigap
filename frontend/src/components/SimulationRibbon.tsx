'use client';

import React, { useState } from 'react';
import { FlaskConical, RotateCcw } from 'lucide-react';
import { useApp } from './AppProvider';

export function SimulationRibbon() {
  const { isSimulationActive, exitSimulation } = useApp();
  const [resetting, setResetting] = useState(false);

  if (!isSimulationActive) return null;

  const handleReset = async () => {
    setResetting(true);
    try {
      await exitSimulation();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      role="status"
      className="no-print px-4 py-2 text-xs sm:text-sm font-bold flex items-center justify-between gap-2"
      style={{ backgroundColor: '#FCE7F3', color: '#9D174D', borderBottom: '2px solid #DB2777' }}
    >
      <div className="flex items-center gap-2">
        <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>MODE SIMULASI — Ini uji coba demo, bukan peringatan resmi PVMBG.</span>
      </div>
      <button
        type="button"
        onClick={handleReset}
        disabled={resetting}
        className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold bg-white text-[#9D174D] border border-[#DB2777] hover:bg-pink-50"
      >
        <RotateCcw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
        <span>Reset</span>
      </button>
    </div>
  );
}
