import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  Compass,
  Gauge,
  GitCompare,
  Layers,
  Presentation,
} from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';

export const NAV_ITEMS = [
  { path: '/escena', label: 'Escena 2D / 3D', short: 'Escena', group: 'Modelo y Operación', icon: Compass },
  { path: '/temporal', label: 'Análisis Temporal', short: 'Temporal', group: 'Modelo y Operación', icon: Activity },
  { path: '/atlas', label: 'Atlas Dinámico', short: 'Atlas', group: 'Verificación P2', icon: Layers },
  { path: '/versiones', label: 'Versiones A/B (M0)', short: 'Versiones', group: 'Módulos P3', icon: GitCompare },
  { path: '/literatura', label: 'Literatura y Datos', short: 'Literatura', group: 'Módulos P3', icon: BookOpen },
  { path: '/metricas', label: 'Métricas y Robustez', short: 'Métricas', group: 'Módulos P3', icon: Gauge },
  { path: '/trl', label: 'TRL y Ciencia Abierta', short: 'TRL · P4', group: 'Módulos P3', icon: Award },
  { path: '/sustentacion', label: 'Modo Sustentación', short: 'Demo guiada', group: 'Presentación', icon: Presentation },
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
          <span className="tabular" style={{ color: '#2ee6d6' }}>8 vistas</span>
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
    </aside>
  );
};
