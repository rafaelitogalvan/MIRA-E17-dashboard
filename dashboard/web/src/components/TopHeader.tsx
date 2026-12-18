import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Download, FileJson, PanelLeft, Presentation, SlidersHorizontal } from 'lucide-react';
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

  const currentNav = NAV_ITEMS.find((n) => n.path === pathname) ?? NAV_ITEMS[0];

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
  };

  const handleExportJson = () => {
    if (!simData) return;
    downloadFile(
      `MIRA_${versionId}_escenario.json`,
      JSON.stringify({ identity: identity?.paquete ?? 'MIRA', version_id: versionId, parameters: params, summary: simData.summary, rows: simData.rows }, null, 2),
      'application/json;charset=utf-8',
    );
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
          <MiraLogo size={24} />
          <span className="mira-brand-name">{identity?.paquete ?? 'MIRA'}</span>
          <span className="mira-brand-sub">EXPLORADOR · E17</span>
        </Link>

        <div className="mira-breadcrumb">
          <span className="mira-hide-sm">{currentNav.group} /</span>
          <strong>{currentNav.label}</strong>
        </div>
      </div>

      <div className="mira-topbar-right">
        <div className="mira-status-pill tabular mira-hide-md" title={identity?.proposito ?? ''}>
          <span className="mira-dot" />
          f_c = {(params.frequency_hz / 1e9).toFixed(0)} GHz · K = {params.gain_rad_s.toFixed(0)} rad/s · {versionId} · TRL 3
        </div>

        <button
          type="button"
          className={`mira-btn ${guidedActive ? 'mira-btn-accent' : ''}`}
          onClick={async () => {
            if (guidedActive) {
              await exitGuidedMode();
            } else {
              await enterGuidedMode();
              navigate('/sustentacion');
            }
          }}
          title="Modo de demostración guiada para sustentación"
        >
          <Presentation size={13} />
          <span className="mira-hide-sm">{guidedActive ? 'Salir Demo' : 'Demo Guiada'}</span>
        </button>

        <button type="button" className="mira-btn mira-hide-sm" onClick={handleExportCsv} title="Exportar muestras a CSV">
          <Download size={13} /> CSV
        </button>

        <button type="button" className="mira-btn mira-hide-sm" onClick={handleExportJson} title="Exportar escenario y resultados a JSON">
          <FileJson size={13} /> JSON
        </button>

        <button
          type="button"
          className={`mira-btn ${drawerOpen ? 'mira-btn-accent' : ''}`}
          onClick={() => setDrawerOpen(!drawerOpen)}
          title="Abrir o cerrar inspector de parámetros"
        >
          <SlidersHorizontal size={13} />
          <span className="mira-hide-sm">Parámetros</span>
        </button>
      </div>
    </header>
  );
};
