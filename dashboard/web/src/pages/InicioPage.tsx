import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Layers, PlayCircle, Radio, ShieldAlert } from 'lucide-react';
import { DecisionPanel } from '../components/DecisionPanel';
import { useMiraStore } from '../store/useMiraStore';

export const InicioPage: React.FC = () => {
  const navigate = useNavigate();
  const { identity, evidence, versionsList, simData, timeIndex, params, versionId, selectScenario } = useMiraStore();
  const rows = simData?.rows ?? [];
  const currentRow = rows[timeIndex] ?? rows[0] ?? null;
  const scenarios = evidence?.escenarios ?? {};

  const handleOpenScenario = async (key: string) => {
    await selectScenario(key);
    navigate('/escena');
  };

  return (
    <div className="mira-page-scroll">
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">Estación Científica MIRA · Caso E17 (300 GHz)</h1>
          <p className="mira-hero-sub">
            Modelado e Ingeniería de Radioenlaces Avanzados · Extensible a bandas mmWave, sub-THz y THz con rangos de validez declarados
          </p>
        </div>
        <div className="mira-subtoolbar-actions">
          <button type="button" className="mira-btn mira-btn-primary" onClick={() => navigate('/escena')}>
            <Compass size={14} /> Abrir Radioenlace 3D
          </button>
          <button type="button" className="mira-btn" onClick={() => navigate('/laboratorio')}>
            <Layers size={14} /> Ir al Laboratorio
          </button>
        </div>
      </div>

      {/* Identidad, Usuario, Decisión y Pregunta Faro */}
      <div className="mira-identity-banner">
        <div className="mira-identity-main">
          <div className="mira-identity-kicker">
            <Radio size={13} />
            <span>{identity?.paquete ?? 'MIRA'} · {identity?.nombre_completo ?? 'Modelado e Ingeniería de Radioenlaces Avanzados'}</span>
            <span className="mira-badge">{identity?.caso_demostrativo ?? '300 GHz'}</span>
            <span className="mira-badge-soft">{identity?.alcance_conceptual ?? 'mmWave · sub-THz · THz'}</span>
          </div>
          <p className="mira-purpose">
            <strong>Propósito:</strong> {identity?.proposito}
          </p>
          <p className="mira-purpose" style={{ marginTop: 2 }}>
            <strong>Decisión apoyada:</strong> {identity?.decision}
          </p>
          <div className="mira-faro-box">
            <strong>Pregunta Faro aprobada:</strong> {identity?.pregunta_faro}
          </div>
        </div>
        <div className="mira-identity-meta">
          <div><span>Usuario objetivo</span><strong>{identity?.usuario}</strong></div>
          <div><span>Autoría</span><strong>{identity?.autoria?.estudiante} ({identity?.autoria?.codigo}) · {identity?.autoria?.bina}</strong></div>
          <div><span>Versiones registradas (M0)</span><strong>{versionsList.map((v) => v.id).join(' · ') || 'v0 · v1 · lit-Adler1946'}</strong></div>
          <div><span>Madurez sustentada</span><strong>TRL {evidence?.trl?.nivel_actual ?? 3} · Evidencia trazable</strong></div>
        </div>
      </div>

      {/* Resumen operativo separado del escenario activo */}
      <DecisionPanel versionId={versionId} params={params} summary={simData?.summary ?? null} currentRow={currentRow} />

      {/* Acceso rápido a los 6 escenarios reproducibles */}
      <div className="mira-card">
        <div className="mira-plot-header">
          <div>
            <div className="mira-plot-title">Escenarios Preparados · Acceso Directo al Simulador</div>
            <div className="mira-plot-sub">Cada escenario ejecuta el motor Python p1_modelo/core.py y abre la escena 3D/2D sincronizada</div>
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
                <div className="mira-small">{sc.question}</div>
                <div className="tabular" style={{ fontSize: 11, color: '#491E34' }}>
                  Margen mín: <strong>{sc.min_margin_db.toFixed(2)} dB</strong> · Slips: <strong>{sc.phase_slips_total}</strong>
                </div>
                <button
                  type="button"
                  className="mira-btn"
                  style={{ marginTop: 'auto', justifyContent: 'space-between' }}
                  onClick={() => void handleOpenScenario(key)}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <PlayCircle size={13} color="#BF4C24" /> Cargar y simular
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
