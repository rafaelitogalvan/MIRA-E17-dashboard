import React from 'react';

/** Logotipo exclusivo de MIRA: retícula de puntería RF + dos pulsos de fase convergiendo en sincronía. */
export const MiraLogo: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="miraBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0e2a3f" />
        <stop offset="100%" stopColor="#07131d" />
      </linearGradient>
      <linearGradient id="miraRing" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#2ee6d6" />
        <stop offset="100%" stopColor="#38bdf8" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#miraBg)" stroke="url(#miraRing)" strokeWidth="2.5" />
    {/* Ejes de mira */}
    <line x1="32" y1="9" x2="32" y2="17" stroke="#5384a6" strokeWidth="2" strokeLinecap="round" />
    <line x1="32" y1="47" x2="32" y2="55" stroke="#5384a6" strokeWidth="2" strokeLinecap="round" />
    <line x1="9" y1="32" x2="17" y2="32" stroke="#5384a6" strokeWidth="2" strokeLinecap="round" />
    <line x1="47" y1="32" x2="55" y2="32" stroke="#5384a6" strokeWidth="2" strokeLinecap="round" />
    {/* Anillo de fase */}
    <circle cx="32" cy="32" r="19" stroke="#1e4968" strokeWidth="2" />
    {/* Dos arcos bioluminiscentes convergiendo (señal RF + oscilador local) */}
    <path d="M16 25 A17 17 0 0 1 41 17" stroke="#2ee6d6" strokeWidth="3" strokeLinecap="round" />
    <path d="M48 39 A17 17 0 0 1 23 47" stroke="#f5b841" strokeWidth="3" strokeLinecap="round" />
    {/* Centro de enganche */}
    <circle cx="32" cy="32" r="5" fill="#2ee6d6" />
    <circle cx="32" cy="32" r="2.2" fill="#07131d" />
  </svg>
);
