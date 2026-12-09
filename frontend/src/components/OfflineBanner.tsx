'use client';

import React from 'react';
import { RefreshCw, WifiOff, AlertTriangle } from 'lucide-react';
import { useApp } from './AppProvider';
import { formatWibTime } from '@/lib/geo';

export function OfflineBanner() {
  const { isOffline, apiError, lastUpdatedAt, refreshData, isRefreshing } = useApp();

  if (!isOffline && !apiError) return null;

  return (
    <div
      role="alert"
      className="no-print px-4 py-2.5 text-sm font-medium flex items-center justify-between gap-3 border-b"
      style={{
        backgroundColor: isOffline ? '#FEF3C7' : '#FFF7ED',
        color: '#78350F',
        borderColor: '#F59E0B',
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isOffline ? (
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="truncate">
          {isOffline
            ? `Mode offline · terakhir ${formatWibTime(lastUpdatedAt)}`
            : `${apiError} (${formatWibTime(lastUpdatedAt)})`}
        </span>
      </div>
      {!isOffline && (
        <button
          type="button"
          onClick={refreshData}
          disabled={isRefreshing}
          className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold bg-white/80 hover:bg-white text-[#78350F] border border-[#F59E0B]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Coba lagi</span>
        </button>
      )}
    </div>
  );
}
