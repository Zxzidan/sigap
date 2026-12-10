import React from 'react';

interface LogoProps {
  size?: number;
  variant?: 'emblem' | 'full';
  className?: string;
}

export function Logo({ size = 36, variant = 'emblem', className = '' }: LogoProps) {
  if (variant === 'full') {
    return (
      <img
        src="/images/sigap-logo.png"
        alt="SIGAP — Pendamping Siaga Bencana Geologi"
        width={size}
        height={size}
        className={`object-contain shrink-0 ${className}`}
      />
    );
  }

  return (
    <img
      src="/images/sigap-emblem.png"
      alt="Logo SIGAP"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`object-contain shrink-0 ${className}`}
    />
  );
}
