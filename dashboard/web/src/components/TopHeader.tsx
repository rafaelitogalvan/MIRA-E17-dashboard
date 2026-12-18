import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Download,
  FileJson,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  PanelLeft,
  Presentation,
  Route,
  SlidersHorizontal,
} from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';
import { MiraLogo } from './MiraLogo';
import { NAV_ITEMS } from './NavRail';

export const TopHeader: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    identity,
    params,
    versionId,
    simData,
    navExpanded,
    drawerOpen,
    guidedActive,
    setNavExpanded,
    setDrawerOpen,
    enterGuidedMode,
    exitGuidedMode,
  } = useMiraStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const currentNav = NAV_ITEMS.find((n) => n.path === pathname) ?? NAV_ITEMS[0];

  useEffect(() => {
    const onDocClick = (ev: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(ev.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const downloadFile = (filename: string, text: string, mime: string) => {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportCsv = () => {
    const rows = simData?.rows;
    if (!rows?.length) return;
    const keys = Object.keys(rows[0]);
    const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => (r as unknown as Record<string, unknown>)[k] ?? '').join(','))].join('\n');
    downloadFile(`MIRA_${versionId}_escenario.csv`, csv, 'text/csv;charset=utf-8');
    setMenuOpen(false);
  };

  const handleExportJson = () => {
    if (!simData) return;
    downloadFile(
      `MIRA_${versionId}_escenario.json`,
      JSON.stringify({ identity: identity?.paquete ?? 'MIRA', version_id: versionId, parameters: params, summary: simData.summary, rows: simData.rows }, null, 2),
      'application/json;charset=utf-8',
    );
    setMenuOpen(false);
  };

  return (
    <header className="mira-topbar">
      <div className="mira-topbar-left">
        <button
          type="button"
          className={`mira-btn mira-btn-icon ${navExpanded ? 'mira-btn-accent' : ''}`}
          onClick={() => setNavExpanded(!navExpanded)}
          title="Plegar o desplegar navegación lateral"
          aria-label="Alternar navegación lateral"
        >
          <PanelLeft size={14} />
        </button>

        <Link to="/escena" className="mira-brand">
          <MiraLogo size={26} />
          <span className="mira-brand-name">{identity?.paquete ?? 'MIRA'}</span>
          <span className="mira-brand-sub">RF STUDIO · E17</span>
        </Link>

        <div className="mira-breadcrumb">
          <span className="mira-hide-sm">{currentNav.group} /</span>
          <strong>{currentNav.label}</strong>
        </div>
      </div>

      <div className="mira-topbar-right">
        <div className="mira-status-pill tabular mira-hide-md" title={identity?.proposito ?? ''}>
          <span className="mira-dot" />
          f_c = {(params.frequency_hz / 1e9).toFixed(0)} GHz · K = {params.gain_rad_s.toFixed(0)} rad/s · {versionId} · Niigata 300 GHz
        </div>

        <button
          type="button"
          className={`mira-btn ${drawerOpen ? 'mira-btn-accent' : ''}`}
          onClick={() => setDrawerOpen(!drawerOpen)}
          title="Abrir o cerrar inspector de parámetros"
        >
          <SlidersHorizontal size={13} />
          <span className="mira-hide-sm">Parámetros</span>
        </button>

        <div className="mira-dropdown-wrap" ref={menuRef}>
          <button
            type="button"
            className="mira-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            title="Acciones, exportaciones, Demo Guiada, Roadmap TRL y Manual"
          >
            <MoreHorizontal size={14} />
            <span className="mira-hide-sm">Acciones</span>
          </button>
          {menuOpen && (
            <div className="mira-dropdown-menu" role="menu">
              <button
                type="button"
                className="mira-dropdown-item"
                onClick={async () => {
                  setMenuOpen(false);
                  if (guidedActive) {
                    await exitGuidedMode();
                  } else {
                    await enterGuidedMode();
                    navigate('/sustentacion');
                  }
                }}
              >
                <Presentation size={14} /> {guidedActive ? 'Salir de Demo Guiada' : 'Iniciar Demo Guiada'}
              </button>
              <button type="button" className="mira-dropdown-item" onClick={handleExportCsv}>
                <Download size={14} /> Exportar simulación (CSV)
              </button>
              <button type="button" className="mira-dropdown-item" onClick={handleExportJson}>
                <FileJson size={14} /> Exportar escenario (JSON)
              </button>
              <button
                type="button"
                className="mira-dropdown-item"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/trl');
                }}
              >
                <Route size={14} /> Roadmap TRL y Madurez
              </button>
              <button
                type="button"
                className="mira-dropdown-item"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/ciencia-abierta');
                }}
              >
                <BookOpen size={14} /> Ciencia abierta y Manual
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="mira-btn mira-btn-icon mira-hide-sm"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
          aria-label="Pantalla completa"
        >
          {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
        </button>
      </div>
    </header>
  );
};
