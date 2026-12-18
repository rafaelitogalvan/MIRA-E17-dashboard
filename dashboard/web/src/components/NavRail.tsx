import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  CloudRain,
  Compass,
  Database,
  FlaskConical,
  Gauge,
  GitCompare,
  Home,
  Layers,
  Route as RouteIcon,
} from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';

export const NAV_ITEMS = [
  { path: '/inicio', label: 'Inicio', short: 'Inicio', group: 'Estación MIRA', icon: Home },
  { path: '/escena', label: 'Radioenlace móvil', short: '3D / 2D', group: 'Modelado Físico', icon: Compass },
  { path: '/geometria', label: 'Geometría y movilidad', short: 'Geometría', group: 'Modelado Físico', icon: RouteIcon },
  { path: '/atmosfera', label: 'Atmósfera y potencia', short: 'Atmósfera', group: 'Modelado Físico', icon: CloudRain },
  { path: '/sincronizacion', label: 'Sincronización', short: 'Adler', group: 'Modelado Físico', icon: Activity },
  { path: '/versiones', label: 'Comparación', short: 'A/B', group: 'Verificación P2/P3', icon: GitCompare },
  { path: '/literatura', label: 'Niigata 300 GHz y Adler', short: 'Niigata', group: 'Verificación P2/P3', icon: Database },
  { path: '/atlas', label: 'Atlas', short: 'Atlas', group: 'Verificación P2/P3', icon: Layers },
  { path: '/metricas', label: 'Métricas', short: 'Métricas', group: 'Verificación P2/P3', icon: Gauge },
  { path: '/trl', label: 'Roadmap TRL', short: 'TRL', group: 'Verificación P2/P3', icon: Award },
  { path: '/laboratorio', label: 'Laboratorio', short: 'Lab', group: 'Experimentación', icon: FlaskConical },
  { path: '/ciencia-abierta', label: 'Ciencia abierta y manual', short: 'Manual', group: 'Documentación', icon: BookOpen },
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
          <span className="tabular" style={{ color: '#B95736' }}>12 vistas</span>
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
          <path d="M0 44 C52 14, 128 60, 214 26 L214 68 L0 68 Z" fill="rgba(191, 76, 36, 0.28)" />
          <path d="M0 54 C68 28, 146 66, 214 40 L214 68 L0 68 Z" fill="rgba(166, 107, 131, 0.22)" />
        </svg>
      )}
    </aside>
  );
};
