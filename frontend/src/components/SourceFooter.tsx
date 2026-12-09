import React from 'react';
import { Clock, ExternalLink, AlertCircle } from 'lucide-react';
import { formatWibTime, isDataStale } from '@/lib/geo';

interface SourceFooterProps {
  name: string;
  url: string;
  updatedAt?: string | null;
}

export function SourceFooter({ name, url, updatedAt }: SourceFooterProps) {
  const stale = isDataStale(updatedAt, 30);

  return (
    <div className="mt-4 pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
      <div className="flex items-center gap-1.5 flex-wrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Sumber: <strong className="font-semibold text-[var(--text)]">{name}</strong> · diperbarui{' '}
          {formatWibTime(updatedAt)}
        </span>
      </div>

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] hover:underline"
      >
        <span>Sumber resmi</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>

      {stale && (
        <div
          className="w-full mt-1 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
          style={{ backgroundColor: '#FEF3C7', color: '#78350F' }}
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Data lebih dari 30 menit lalu — kemungkinan belum terkini. Tarik untuk menyegarkan.</span>
        </div>
      )}
    </div>
  );
}
