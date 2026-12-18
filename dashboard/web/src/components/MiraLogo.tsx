import React from 'react';

/** Logotipo exclusivo de MIRA: onda RF cálida convergiendo en retícula de puntería sobre borgoña y cobre. */
export const MiraLogo: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="miraCrestBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#5D1E35" />
        <stop offset="100%" stopColor="#2E0C19" />
      </linearGradient>
      <linearGradient id="miraCopperArc" x1="8" y1="40" x2="56" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F2A673" />
        <stop offset="55%" stopColor="#D66B3B" />
        <stop offset="100%" stopColor="#C44D28" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#miraCrestBg)" stroke="#D98A63" strokeWidth="2.2" />
    {/* Anillo exterior de retícula */}
    <circle cx="32" cy="32" r="20" stroke="#85455C" strokeWidth="1.6" strokeDasharray="4 3" />
    {/* Ejes cardinales de la "mira" */}
    <line x1="32" y1="8" x2="32" y2="16" stroke="#E9B896" strokeWidth="2" strokeLinecap="round" />
    <line x1="32" y1="48" x2="32" y2="56" stroke="#E9B896" strokeWidth="2" strokeLinecap="round" />
    <line x1="8" y1="32" x2="16" y2="32" stroke="#E9B896" strokeWidth="2" strokeLinecap="round" />
    <line x1="48" y1="32" x2="56" y2="32" stroke="#E9B896" strokeWidth="2" strokeLinecap="round" />
    {/* Onda portadora estilizada M de MIRA en enlace Tx -> Rx */}
    <path
      d="M12 37 C17 20, 23 20, 27 32 C31 44, 37 44, 41 29 C44 19, 49 21, 52 28"
      stroke="url(#miraCopperArc)"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Nodo transmisor y haz al punto de mira */}
    <circle cx="32" cy="32" r="4.4" fill="#F4A26E" stroke="#3A1121" strokeWidth="1.4" />
    <circle cx="52" cy="28" r="2.6" fill="#FCE7D6" />
  </svg>
);
