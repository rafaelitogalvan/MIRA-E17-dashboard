import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Compass, Database, Layers, PlayCircle, ShieldAlert } from 'lucide-react';
import { DecisionPanel } from '../components/DecisionPanel';
import { useMiraStore } from '../store/useMiraStore';

export const InicioPage: React.FC = () => {
  const navigate = useNavigate();
  const { evidence, simData, timeIndex, params, versionId, selectScenario } = useMiraStore();
  const rows = simData?.rows ?? [];
  const currentRow = rows[timeIndex] ?? rows[0] ?? null;
  const scenarios = evidence?.escenarios ?? {};

  const handleOpenScenario = async (key: string) => {
    await selectScenario(key);
    navigate('/escena');
  };

  return (
    <div className="mira-page-scroll">
      {/* Encabezado limpio y directo */}
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">MIRA · Simulador de Radioenlaces Móviles (300 GHz)</h1>
          <p className="mira-hero-sub">
            Propagación sub-THz, atenuación ITU-R P.838-3 y sincronización de fase Adler en tiempo real.
          </p>
        </div>
        <div className="mira-subtoolbar-actions">
          <button type="button" className="mira-btn mira-btn-primary" onClick={() => navigate('/escena')}>
            <Compass size={14} /> Abrir Radioenlace 3D
          </button>
          <button type="button" className="mira-btn" onClick={() => navigate('/literatura')}>
            <Database size={14} /> Contraste Niigata 300 GHz
          </button>
          <button type="button" className="mira-btn" onClick={() => navigate('/atlas')}>
            <Layers size={14} /> Atlas Dinámico
          </button>
        </div>
      </div>

      {/* 4 indicadores esenciales sin bloques de texto largos */}
      <div className="mira-kpi-strip">
        <div className="mira-kpi-tile">
          <span className="mira-kpi-label">Banda demostrativa</span>
          <span className="mira-kpi-value tabular">300 GHz</span>
          <span className="mira-kpi-sub">Extensible 1–1000 GHz · λ = 1,00 mm</span>
        </div>
        <div className="mira-kpi-tile">
          <span className="mira-kpi-label">Validación experimental</span>
          <span className="mira-kpi-value tabular">Niigata · 30 pts</span>
          <span className="mira-kpi-sub">154 / 300 GHz LoS + NLoS (arXiv:2509.10752)</span>
        </div>
        <div className="mira-kpi-tile">
          <span className="mira-kpi-label">Verificación numérica</span>
          <span className="mira-kpi-value tabular">27 / 27 Pruebas</span>
          <span className="mira-kpi-sub">Adler (1946) + ITU-R P.838-3 + RK4</span>
        </div>
        <div className="mira-kpi-tile">
          <span className="mira-kpi-label">Madurez y documentación</span>
          <span className="mira-kpi-value tabular">TRL {evidence?.trl?.nivel_actual ?? 3} · v2.0</span>
          <span className="mira-kpi-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <BookOpen size={11} /> E17 · Sheyla Castañeda
          </span>
        </div>
      </div>

      {/* Diagnóstico operativo activo */}
      <DecisionPanel versionId={versionId} params={params} summary={simData?.summary ?? null} currentRow={currentRow} />

      {/* 6 escenarios reproducibles listos para simular */}
      <div className="mira-card">
        <div className="mira-plot-header">
          <div>
            <div className="mira-plot-title">Escenarios Reproducibles</div>
            <div className="mira-plot-sub">Selecciona un escenario para simularlo directamente en el visor 3D</div>
          </div>
        </div>
        <div style={{ padding: 12 }} className="mira-grid-3">
          {Object.entries(scenarios).map(([key, sc]) => {
            const ok = sc.power_ok_all_horizon && sc.sync_ok_last_20_percent;
            return (
              <div key={key} className="mira-subbox" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong>{sc.title}</strong>
                  <span className={`mira-pill ${ok ? 'ok' : 'bad'}`}>
                    {ok ? <CheckCircle2 size={11} /> : <ShieldAlert size={11} />}
                    {ok ? 'OK' : 'Falla'}
                  </span>
                </div>
                <div className="tabular" style={{ fontSize: 11, color: '#5A2E45' }}>
                  M_mín: <strong>{sc.min_margin_db.toFixed(1)} dB</strong> · Slips: <strong>{sc.phase_slips_total}</strong>
                </div>
                <button
                  type="button"
                  className="mira-btn"
                  style={{ marginTop: 'auto', justifyContent: 'space-between' }}
                  onClick={() => void handleOpenScenario(key)}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <PlayCircle size={13} color="#B95736" /> Simular
                  </span>
                  <ArrowRight size={13} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
