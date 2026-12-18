import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  CloudRain,
  Compass,
  Gauge,
  GitCompare,
  Layers,
  Presentation,
} from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';

export const NAV_ITEMS = [
  { path: '/escena', label: 'Escena 3D / 2D', short: 'Escena', group: 'Modelo y Operación', icon: Compass },
  { path: '/temporal', label: 'Sincronización y Tiempo', short: 'Temporal', group: 'Modelo y Operación', icon: Activity },
  { path: '/atmosfera', label: 'Atmósfera y Geometría', short: 'Atmósfera', group: 'Modelo y Operación', icon: CloudRain },
  { path: '/atlas', label: 'Atlas Dinámico', short: 'Atlas', group: 'Verificación P2', icon: Layers },
  { path: '/versiones', label: 'Comparación A/B (M0)', short: 'Versiones', group: 'Módulos P3', icon: GitCompare },
  { path: '/literatura', label: 'Literatura y Datos', short: 'Literatura', group: 'Módulos P3', icon: BookOpen },
  { path: '/metricas', label: 'Métricas y Robustez', short: 'Métricas', group: 'Módulos P3', icon: Gauge },
  { path: '/trl', label: 'Roadmap TRL', short: 'TRL · P4', group: 'Módulos P3', icon: Award },
  { path: '/sustentacion', label: 'Modo Demostración', short: 'Demo guiada', group: 'Presentación', icon: Presentation },
];

export const NavRail: React.FC = () => {
  const navExpanded = useMiraStore((s) => s.navExpanded);
  const setNavExpanded = useMiraStore((s) => s.setNavExpanded);

  const groups = Array.from(new Set(NAV_ITEMS.map((i) => i.group)));

  return (
    <aside className={`mira-rail ${navExpanded ? '' : 'collapsed'}`} aria-label="Navegación principal">
      {navExpanded && (
        <div className="mira-rail-head">
          <span>MIRA Explorador</span>
          <span className="tabular" style={{ color: '#F2A673' }}>9 vistas</span>
        </div>
      )}
      {groups.map((grp) => (
        <div key={grp} className="mira-rail-sec">
          {navExpanded && <div className="mira-rail-cat">{grp}</div>}
          {NAV_ITEMS.filter((i) => i.group === grp).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                title={item.label}
                onClick={() => {
                  if (window.innerWidth <= 1100 && navExpanded) setNavExpanded(false);
                }}
                className={({ isActive }) => `mira-rail-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={16} style={{ flexShrink: 0 }} />
                {navExpanded && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </div>
      ))}

      {navExpanded && (
        <svg viewBox="0 0 214 68" width="214" height="68" className="mira-rail-wave" aria-hidden="true">
          <path d="M0 44 C52 14, 128 60, 214 26 L214 68 L0 68 Z" fill="rgba(196, 91, 44, 0.28)" />
          <path d="M0 54 C68 28, 146 66, 214 40 L214 68 L0 68 Z" fill="rgba(226, 136, 88, 0.18)" />
        </svg>
      )}
    </aside>
  );
};
