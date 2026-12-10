import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import type { VolcanoLevel } from '@/lib/types';

interface StatusBadgeProps {
  level: VolcanoLevel;
  label?: string;
  size?: 'sm' | 'md';
}

const LEVEL_STYLES: Record<
  VolcanoLevel,
  { bg: string; text: string; defaultLabel: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  1: { bg: '#2E7D32', text: '#FFFFFF', defaultLabel: 'Normal', Icon: CheckCircle2 },
  2: { bg: '#F9A825', text: '#14202B', defaultLabel: 'Waspada', Icon: AlertTriangle },
  3: { bg: '#EF6C00', text: '#FFFFFF', defaultLabel: 'Siaga', Icon: ShieldAlert },
  4: { bg: '#C62828', text: '#FFFFFF', defaultLabel: 'Awas', Icon: AlertOctagon },
  0: { bg: '#607D8B', text: '#FFFFFF', defaultLabel: 'Tidak diketahui', Icon: HelpCircle },
};

export function StatusBadge({ level, label, size = 'md' }: StatusBadgeProps) {
  const cfg = LEVEL_STYLES[level] ?? LEVEL_STYLES[0];
  const Icon = cfg.Icon;
  const text = label || cfg.defaultLabel;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold tracking-wide uppercase whitespace-nowrap ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      }`}
      style={{ backgroundColor: cfg.bg, color: cfg.text }}
      role="status"
      aria-label={`Status level ${text}`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
