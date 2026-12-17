import React from 'react';
import { ChevronLeft, ChevronRight, PlayCircle, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DecisionPanel } from '../components/DecisionPanel';
import { Scene2DAndReticle } from '../components/Scene2DAndReticle';
import { useMiraStore } from '../store/useMiraStore';

const ORDER = [
  'nominal',
  'alta_movilidad',
  'potencia_insuficiente',
  'bloqueo',
  'lluvia_intensa_supuesta',
  'perdida_umbral_estatico',
];

export const GuidedDemoPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    evidence,
    guidedActive,
    guidedStep,
    params,
    versionId,
    simData,
    timeIndex,
    enterGuidedMode,
    setGuidedStep,
    exitGuidedMode,
    selectScenario,
  } = useMiraStore();

  const scenarios = evidence?.escenarios ?? {};
  const activeKey = ORDER[guidedStep] ?? 'nominal';
  const item = scenarios[activeKey];
  const rows = simData?.rows ?? [];
  const currentRow = rows[timeIndex] ?? rows[0];

  return (
    <div className="mira-page-scroll">
      <div className="mira-card" style={{ padding: 14 }}>
        <div className="mira-plot-header" style={{ margin: '-14px -14px 12px' }}>
          <div>
            <div className="mira-plot-title">Modo Demostración Guiada para Sustentación (6 Escenarios Preparados)</div>
            <div className="mira-plot-sub">
              Recorre pregunta, parámetros, resultado esperado vs calculado y límite; restaura tus parámetros al salir
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {!guidedActive ? (
              <button type="button" className="mira-btn mira-btn-primary" onClick={() => void enterGuidedMode()}>
                <PlayCircle size={13} /> Iniciar recorrido
              </button>
            ) : (
              <button type="button" className="mira-btn" onClick={() => void exitGuidedMode()}>
                <RotateCcw size={13} /> Salir y restaurar
              </button>
            )}
          </div>
        </div>

        {/* Selector directo de los 6 pasos */}
        <div className="mira-guided-steps">
          {ORDER.map((k, idx) => {
            const sc = scenarios[k];
            const active = guidedStep === idx;
            return (
              <button
                key={k}
                type="button"
                className={`mira-guided-pill ${active ? 'active' : ''}`}
                onClick={() => {
                  if (!guidedActive) {
                    void enterGuidedMode().then(() => setGuidedStep(idx));
                  } else {
                    void setGuidedStep(idx);
                  }
                }}
              >
                <span className="tabular">{idx + 1}.</span> {sc?.title ?? k}
              </button>
            );
          })}
        </div>

        {item && (
          <div className="mira-guided-card">
            <div className="mira-guided-head">
              <h3>Escenario {guidedStep + 1}/6 · {item.title}</h3>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="mira-btn"
                  disabled={guidedStep === 0}
                  onClick={() => void setGuidedStep(guidedStep - 1)}
                >
                  <ChevronLeft size={13} /> Anterior
                </button>
                <button
                  type="button"
                  className="mira-btn mira-btn-primary"
                  disabled={guidedStep >= ORDER.length - 1}
                  onClick={() => void setGuidedStep(guidedStep + 1)}
                >
                  Siguiente <ChevronRight size={13} />
                </button>
                <button
                  type="button"
                  className="mira-btn"
                  onClick={() => {
                    void selectScenario(activeKey);
                    navigate('/temporal');
                  }}
                >
                  Ver gráficas temporales
                </button>
              </div>
            </div>

            <div className="mira-grid-2" style={{ marginTop: 10 }}>
              <div className="mira-subbox">
                <p><strong>Pregunta de ingeniería:</strong> {item.question}</p>
                <p><strong>Resultado esperado:</strong> {item.expected}</p>
                <p style={{ marginBottom: 0 }}><strong>Límite declarado:</strong> {item.limit}</p>
              </div>
              <div className="mira-subbox tabular">
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Parámetros del escenario</div>
                <div>f_c = {(item.parameters.frequency_hz / 1e9).toFixed(0)} GHz · v = {item.parameters.speed_m_s} m/s · b = {item.parameters.offset_m} m</div>
                <div>K = {item.parameters.gain_rad_s} rad/s · ρ = {item.parameters.residual_fraction} · t ∈ [{item.parameters.start_time_s}, {item.parameters.start_time_s + item.parameters.duration_s}] s</div>
                <div>P_tx = {item.parameters.tx_dbm} dBm · G = {item.parameters.gains_db} dB · S_rx = {item.parameters.sensitivity_dbm} dBm</div>
                <div>Gases = {item.parameters.gas_db_km} dB/km · Lluvia = {item.parameters.rain_db_km} dB/km · Obs = {item.parameters.obstacle_db} dB ({item.parameters.obstacle_mode})</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {currentRow && <Scene2DAndReticle params={params} rows={rows} currentRow={currentRow} versionId={versionId} />}
      <DecisionPanel versionId={versionId} params={params} summary={simData?.summary ?? null} currentRow={currentRow ?? null} />
    </div>
  );
};
