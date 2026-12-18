import React from 'react';

/**
 * Emblema geométrico MIRA E17 (Sub-THz 300 GHz · Sincronización Adler).
 * Paleta oficial: Berenjena profundo (#491E34), Terracota (#BF4C24), Malva (#A66B83), Marfil (#F8F1E7).
 */
export const MiraLogo: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="miraHexBg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#5D2441" />
        <stop offset="55%" stopColor="#491E34" />
        <stop offset="100%" stopColor="#26101B" />
      </linearGradient>
      <linearGradient id="miraTerracottaBeam" x1="12" y1="42" x2="54" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F5B286" />
        <stop offset="50%" stopColor="#E06D43" />
        <stop offset="100%" stopColor="#BF4C24" />
      </linearGradient>
    </defs>

    {/* Escudo hexagonal técnico */}
    <path
      d="M32 3 L56.5 17.2 V46.8 L32 61 L7.5 46.8 V17.2 Z"
      fill="url(#miraHexBg)"
      stroke="#A66B83"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />

    {/* Anillo de retícula y arcos de frente de onda sub-THz */}
    <circle cx="32" cy="32" r="18.5" stroke="#A66B83" strokeOpacity="0.55" strokeWidth="1.35" strokeDasharray="3.5 3" />
    <path d="M40 20.5 A14 14 0 0 1 40 43.5" stroke="#F8F1E7" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M44.5 16.8 A19 19 0 0 1 44.5 47.2" stroke="#E06D43" strokeOpacity="0.65" strokeWidth="1.4" strokeLinecap="round" />

    {/* Ejes cardinales de puntería */}
    <line x1="32" y1="8.5" x2="32" y2="14.5" stroke="#F8F1E7" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="32" y1="49.5" x2="32" y2="55.5" stroke="#F8F1E7" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="10" y1="32" x2="15.5" y2="32" stroke="#F8F1E7" strokeWidth="1.8" strokeLinecap="round" />

    {/* Onda portadora estilizada M de MIRA convergiendo al foco */}
    <path
      d="M15 39 L21.5 22.5 L28 36.5 L34.5 22.5 L40.5 32 H50.5"
      stroke="url(#miraTerracottaBeam)"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Foco de enganche de fase */}
    <circle cx="50.5" cy="32" r="3.4" fill="#F8F1E7" stroke="#BF4C24" strokeWidth="1.8" />
    <circle cx="21.5" cy="22.5" r="2.1" fill="#F5B286" />
  </svg>
);
