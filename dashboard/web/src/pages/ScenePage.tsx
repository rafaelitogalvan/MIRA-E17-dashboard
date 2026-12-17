import React, { Suspense, lazy, useState } from 'react';
import { Box, Eye, Info } from 'lucide-react';
import { DecisionPanel } from '../components/DecisionPanel';
import { MathFormula } from '../components/MathFormula';
import { Scene2DAndReticle } from '../components/Scene2DAndReticle';
import { useMiraStore } from '../store/useMiraStore';

const Scene3DLazy = lazy(() => import('../components/Scene3D').then((m) => ({ default: m.Scene3D })));

export const ScenePage: React.FC = () => {
  const { identity, params, versionId, simData, timeIndex, simError, selectedScenario, evidence } = useMiraStore();
  const [view3D, setView3D] = useState(false);

  const rows = simData?.rows ?? [];
  const currentRow = rows[timeIndex] ?? rows[0];
  const scenarioMeta = evidence?.escenarios?.[selectedScenario];

  return (
    <div className="mira-page-scroll">
      {/* Cabecera de Identidad M1 + Pregunta Faro */}
      <div className="mira-identity-banner">
        <div className="mira-identity-main">
          <div className="mira-identity-kicker">
            <span>{identity?.paquete ?? 'MIRA'} · {identity?.nombre_completo ?? 'Modelado e Ingeniería de Radioenlaces Avanzados'}</span>
            <span className="mira-badge">{identity?.caso_demostrativo ?? '300 GHz'}</span>
            <span className="mira-badge-soft">{identity?.alcance_conceptual ?? 'mmWave · sub-THz · THz'}</span>
          </div>
          <p className="mira-purpose">{identity?.proposito}</p>
          <div className="mira-faro-box">
            <strong>Pregunta Faro:</strong> {identity?.pregunta_faro}
          </div>
        </div>
        <div className="mira-identity-meta">
          <div><span>Usuario</span><strong>{identity?.usuario}</strong></div>
          <div><span>Modelo / Tablero</span><strong>{identity?.modelo_p1} · v{identity?.version_dashboard}</strong></div>
          <div><span>TRL actual</span><strong>TRL {evidence?.trl?.nivel_actual ?? 3} (evidencia verificada)</strong></div>
        </div>
      </div>

      {simError && (
        <div className="mira-alert-error" role="alert">
          <strong>Error de validación o simulación:</strong> {simError}
        </div>
      )}

      {/* Barra de escena + selector 2D / 3D */}
      <div className="mira-subtoolbar">
        <div className="mira-subtoolbar-left">
          <Info size={14} style={{ color: '#2ee6d6', flexShrink: 0 }} />
          <span>
            Escenario activo: <strong>{scenarioMeta?.title ?? 'Personalizado'}</strong>
            {scenarioMeta ? ` — ${scenarioMeta.question}` : ''}
          </span>
        </div>
        <div className="mira-subtoolbar-actions">
          <button
            type="button"
            className={`mira-btn ${!view3D ? 'mira-btn-primary' : ''}`}
            onClick={() => setView3D(false)}
          >
            <Eye size={13} /> Vista 2D + Retícula
          </button>
          <button
            type="button"
            className={`mira-btn ${view3D ? 'mira-btn-primary' : ''}`}
            onClick={() => setView3D(true)}
          >
            <Box size={13} /> Vista 3D Geométrica
          </button>
        </div>
      </div>

      {/* KPIs instantáneos sincronizados con el cursor t */}
      {currentRow && (
        <div className="mira-kpi-strip tabular">
          <div className="mira-kpi">
            <span>Tiempo t</span>
            <strong>{currentRow.time_s.toFixed(3)} s</strong>
          </div>
          <div className="mira-kpi">
            <span>Distancia d(t)</span>
            <strong>{(currentRow.distance_m ?? params.offset_m).toFixed(2)} m</strong>
          </div>
          <div className="mira-kpi">
            <span>Doppler f_D(t)</span>
            <strong>{currentRow.doppler_hz.toFixed(1)} Hz</strong>
          </div>
          <div className="mira-kpi">
            <span>Doppler residual Δf</span>
            <strong>{currentRow.residual_doppler_hz.toFixed(2)} Hz</strong>
          </div>
          <div className="mira-kpi">
            <span>Fase continua φ</span>
            <strong>{currentRow.phase_rad.toFixed(3)} rad</strong>
          </div>
          <div className="mira-kpi">
            <span>Umbral estático</span>
            <strong className={currentRow.inside_static_threshold ? 'txt-ok' : 'txt-bad'}>
              {currentRow.inside_static_threshold ? 'Dentro (|2πΔf| ≤ K)' : 'Fuera (|2πΔf| > K)'}
            </strong>
          </div>
          {versionId === 'v1' && (
            <>
              <div className="mira-kpi">
                <span>Potencia Rx</span>
                <strong>{(currentRow.rx_dbm ?? 0).toFixed(2)} dBm</strong>
              </div>
              <div className="mira-kpi">
                <span>Margen M(t)</span>
                <strong className={(currentRow.margin_db ?? 0) >= 0 ? 'txt-ok' : 'txt-bad'}>
                  {(currentRow.margin_db ?? 0).toFixed(2)} dB
                </strong>
              </div>
            </>
          )}
        </div>
      )}

      {/* Escena principal 2D o 3D */}
      {currentRow && (
        view3D ? (
          <Suspense fallback={<div className="mira-card" style={{ padding: 24 }}>Inicializando escena 3D…</div>}>
            <Scene3DLazy params={params} rows={rows} currentRow={currentRow} />
          </Suspense>
        ) : (
          <Scene2DAndReticle params={params} rows={rows} currentRow={currentRow} versionId={versionId} />
        )
      )}

      {/* Diagnóstico operativo separado */}
      <DecisionPanel versionId={versionId} params={params} summary={simData?.summary ?? null} currentRow={currentRow ?? null} />

      {/* Ecuaciones de referencia rápida */}
      <div className="mira-card" style={{ padding: 12 }}>
        <div className="mira-section-label">Ecuaciones del núcleo Python (fuente única de verdad)</div>
        <div className="mira-formula-grid">
          <MathFormula displayMode tex={String.raw`r(t) = [v t,\; b],\quad d(t) = \sqrt{(vt)^2 + b^2},\quad f_D(t) = -\frac{f_c}{c}\frac{v^2 t}{d(t)}`} />
          <MathFormula displayMode tex={String.raw`\frac{d\phi}{dt} = 2\pi \rho f_D(t) - K \sin(\phi),\quad M(t) = P_{\text{tx}} + G_{\text{tx+rx}} - L_{\text{total}}(t) - S_{\text{rx}}`} />
        </div>
      </div>
    </div>
  );
};
