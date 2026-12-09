import React from 'react';

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#1F5F5B" />
      <path d="M10 48L28 20L39 36L45 27L54 48H10Z" fill="#E8EDF2" />
      <path d="M28 20L33.5 28.5L30 31L28 27.5L25 31L22 28.5L28 20Z" fill="#4FB3AC" />
      <circle cx="28" cy="14" r="6.5" fill="#1F5F5B" stroke="#E8EDF2" strokeWidth="2" />
      <path
        d="M28 10.2L31 11.6V14.2C31 16 29.7 17.4 28 18C26.3 17.4 25 16 25 14.2V11.6L28 10.2Z"
        fill="#4FB3AC"
      />
    </svg>
  );
}
