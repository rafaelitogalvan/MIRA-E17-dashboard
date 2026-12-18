import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Activity, BarChart3, Box, Compass, Eye, Radio } from 'lucide-react';
import { DecisionPanel } from '../components/DecisionPanel';
import { MathFormula } from '../components/MathFormula';
import { Scene2DAndReticle } from '../components/Scene2DAndReticle';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';
import type { SimRow } from '../types/mira';

const Scene3DLazy = lazy(() => import('../components/Scene3D').then((m) => ({ default: m.Scene3D })));

interface SparkProps {
  values: number[];
  color: string;
  fill: string;
  cursorFrac: number;
  refZero?: boolean;
}

const MiniSparkline: React.FC<SparkProps> = ({ values, color, fill, cursorFrac, refZero }) => {
  if (values.length < 2) return null;
  const w = 240;
  const h = 64;
  const minV = Math.min(...values, refZero ? 0 : values[0]);
  const maxV = Math.max(...values, refZero ? 0 : values[0]);
  const span = Math.max(1e-6, maxV - minV);
  const pad = span * 0.14;
  const lo = minV - pad;
  const hi = maxV + pad;
  const sx = (i: number) => (i / (values.length - 1)) * w;
  const sy = (v: number) => h - 6 - ((v - lo) / (hi - lo)) * (h - 12);

  const pts = values.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(' ');
  const area = `0,${h} ${pts} ${w},${h}`;
  const zeroY = sy(0);
  const cx = Math.max(0, Math.min(w, cursorFrac * w));

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: '100%', height: 60, display: 'block', background: '#FAF4EE', borderRadius: 4, border: '1px solid #E5D7C9' }}>
      {refZero && (
        <line x1={0} y1={zeroY} x2={w} y2={zeroY} stroke="#B89F92" strokeWidth="1" strokeDasharray="4 3" />
      )}
      <polygon points={area} fill={fill} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.1" />
      <line x1={cx} y1={2} x2={cx} y2={h - 2} stroke="#4A182B" strokeWidth="1.4" strokeDasharray="2 2" />
    </svg>
  );
};

export const ScenePage: React.FC = () => {
  const { identity, params, versionId, simData, timeIndex, simError, selectedScenario, evidence, setTimeIndex } = useMiraStore();
  const [view3D, setView3D] = useState(true);
  const [plotMode, setPlotMode] = useState<'margin' | 'phase'>('margin');

  const rows: SimRow[] = simData?.rows ?? [];
  const currentRow = rows[timeIndex] ?? rows[0];
  const scenarioMeta = evidence?.escenarios?.[selectedScenario];
  const cursorFrac = rows.length > 1 ? timeIndex / (rows.length - 1) : 0;

  const sampleStep = Math.max(1, Math.floor(rows.length / 80));
  const sampled = rows.filter((_, idx) => idx % sampleStep === 0);
  const marginSeries = sampled.map((r) => r.margin_db ?? 0);
  const phaseWrapSeries = sampled.map((r) => r.phase_wrapped_rad);
  const dopplerSeries = sampled.map((r) => r.doppler_hz);

  const summary = simData?.summary ?? null;
  const marginNow = currentRow?.margin_db ?? 0;
  const powerGood = versionId === 'v1' ? Boolean(summary?.power_ok_all_horizon) : false;
  const syncGood = Boolean(summary?.sync_ok_last_20_percent);
  const approaching = (currentRow?.doppler_hz ?? 0) >= 0;

  // Rangos fijos en Y para evitar cualquier vibración del eje durante la reproducción temporal
  const { tRange, marginYRange, phaseYRange } = useMemo(() => {
    if (!rows.length) {
      return { tRange: [-2, 2] as [number, number], marginYRange: [-5, 30] as [number, number], phaseYRange: [-3.5, 3.5] as [number, number] };
    }
    const t0 = rows[0].time_s;
    const t1 = rows[rows.length - 1].time_s;
    const ms = rows.map((r) => r.margin_db ?? 0);
    const mMin = Math.min(0, ...ms);
    const mMax = Math.max(5, ...ms);
    const mPad = Math.max(2, (mMax - mMin) * 0.14);
    const ps = rows.map((r) => r.phase_wrapped_rad);
    const pMin = Math.min(-3.2, ...ps);
    const pMax = Math.max(3.2, ...ps);
    return {
      tRange: [t0, t1] as [number, number],
      marginYRange: [mMin - mPad, mMax + mPad] as [number, number],
      phaseYRange: [pMin - 0.3, pMax + 0.3] as [number, number],
    };
  }, [rows]);

  return (
    <div className="mira-page-scroll">
      {/* Encabezado editorial compacto */}
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">Radioenlace móvil · {scenarioMeta?.title ?? 'Personalizado'}</h1>
          <p className="mira-hero-sub">
            {scenarioMeta ? scenarioMeta.question : `Banda ${identity?.caso_demostrativo ?? '300 GHz'} · Propagación con lluvia supuesta y sincronización Adler`}
          </p>
        </div>
        <div className="mira-subtoolbar-actions" style={{ alignItems: 'center' }}>
          <span className="mira-badge tabular">
            t = {(currentRow?.time_s ?? params.start_time_s).toFixed(2)} s · v = {params.speed_m_s.toFixed(1)} m/s ({(params.speed_m_s * 3.6).toFixed(0)} km/h)
          </span>
          <button
            type="button"
            className={`mira-btn ${view3D ? 'mira-btn-primary' : ''}`}
            onClick={() => setView3D(true)}
          >
            <Box size={13} /> Vista 3D Geométrica
          </button>
          <button
            type="button"
            className={`mira-btn ${!view3D ? 'mira-btn-primary' : ''}`}
            onClick={() => setView3D(false)}
          >
            <Eye size={13} /> Vista 2D + Retícula
          </button>
        </div>
      </div>

      {simError && (
        <div className="mira-alert-error" role="alert">
          <strong>Error de validación o simulación:</strong> {simError}
        </div>
      )}

      {/* Escena principal 3D + Gráfica temporal acoplada en tiempo real */}
      {currentRow && (
        <div className="mira-scene-split">
          <div>
            {view3D ? (
              <Suspense fallback={<div className="mira-card" style={{ padding: 24 }}>Inicializando escena 3D…</div>}>
                <Scene3DLazy params={params} rows={rows} currentRow={currentRow} versionId={versionId} />
              </Suspense>
            ) : (
              <Scene2DAndReticle params={params} rows={rows} currentRow={currentRow} versionId={versionId} />
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className={`mira-btn ${plotMode === 'margin' ? 'mira-btn-primary' : ''}`}
                onClick={() => setPlotMode('margin')}
              >
                Margen / Potencia
              </button>
              <button
                type="button"
                className={`mira-btn ${plotMode === 'phase' ? 'mira-btn-primary' : ''}`}
                onClick={() => setPlotMode('phase')}
              >
                Fase Adler φ(t)
              </button>
            </div>
            <ScientificPlot
              title={plotMode === 'margin' && versionId === 'v1' ? 'Respuesta temporal acoplada · Margen M(t)' : 'Respuesta temporal acoplada · Fase Adler φ(t)'}
              subtitle="Haz clic en la curva para mover el instante t del visor 3D"
              height={422}
              onPointClick={(tClicked) => {
                if (!rows.length) return;
                let bestIdx = 0;
                let bestDist = Infinity;
                rows.forEach((r, idx) => {
                  const d = Math.abs(r.time_s - tClicked);
                  if (d < bestDist) {
                    bestDist = d;
                    bestIdx = idx;
                  }
                });
                setTimeIndex(bestIdx);
              }}
              data={
                plotMode === 'margin' && versionId === 'v1'
                  ? [
                      {
                        x: rows.map((r) => r.time_s),
                        y: rows.map((r) => r.margin_db ?? 0),
                        type: 'scatter',
                        mode: 'lines',
                        name: 'Margen M(t) [dB]',
                        line: { color: MIRA_PLOT_COLORS.teal, width: 2.3 },
                      },
                      {
                        x: [rows[0]?.time_s ?? 0, rows[rows.length - 1]?.time_s ?? 1],
                        y: [0, 0],
                        type: 'scatter',
                        mode: 'lines',
                        name: 'Umbral 0 dB',
                        line: { color: MIRA_PLOT_COLORS.crimson, width: 1.5, dash: 'dash' },
                      },
                      {
                        x: [currentRow.time_s],
                        y: [currentRow.margin_db ?? 0],
                        type: 'scatter',
                        mode: 'markers',
                        name: 'Instante actual',
                        marker: { color: MIRA_PLOT_COLORS.orange, size: 9, line: { width: 1.5, color: '#FFFFFF' } },
                      },
                    ]
                  : [
                      {
                        x: rows.map((r) => r.time_s),
                        y: rows.map((r) => r.phase_wrapped_rad),
                        type: 'scatter',
                        mode: 'lines',
                        name: 'Fase envuelta φ(t) [rad]',
                        line: { color: MIRA_PLOT_COLORS.orange, width: 2.3 },
                      },
                      {
                        x: [currentRow.time_s],
                        y: [currentRow.phase_wrapped_rad],
                        type: 'scatter',
                        mode: 'markers',
                        name: 'Instante actual',
                        marker: { color: MIRA_PLOT_COLORS.teal, size: 9, line: { width: 1.5, color: '#FFFFFF' } },
                      },
                    ]
              }
              layout={miraPlotLayout(
                'Tiempo t [s]',
                plotMode === 'margin' && versionId === 'v1' ? 'Margen M(t) [dB]' : 'Fase φ(t) [rad]',
                {
                  xaxis: { range: tRange, autorange: false, fixedrange: true },
                  yaxis: {
                    range: plotMode === 'margin' && versionId === 'v1' ? marginYRange : phaseYRange,
                    autorange: false,
                    fixedrange: true,
                  },
                  shapes: [
                    {
                      type: 'line',
                      x0: currentRow.time_s,
                      x1: currentRow.time_s,
                      y0: 0,
                      y1: 1,
                      yref: 'paper',
                      line: { color: '#5A2E45', width: 1.5, dash: 'dot' },
                    },
                  ],
                },
              )}
              exportName="MIRA_Escena_Respuesta_Acoplada"
            />
          </div>
        </div>
      )}

      {/* 3 Tarjetas inferiores con sparklines sincronizadas estilo estación científica */}
      {currentRow && (
        <div className="mira-grid-3">
          <div className="mira-metric-hero-card">
            <div className="mira-metric-hero-top">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <BarChart3 size={14} color="#C45B2C" /> Margen de potencia
              </span>
              <span className={`mira-pill ${versionId === 'v0' ? 'warn' : powerGood ? 'ok' : 'bad'}`}>
                {versionId === 'v0' ? 'Solo fase (v0)' : powerGood ? '✓ Enlace robusto' : 'Margen insuficiente'}
              </span>
            </div>
            <div className="mira-metric-hero-val-row">
              <div className="mira-metric-hero-val tabular">
                {versionId === 'v1' ? `${marginNow.toFixed(1)} dB` : 'N/A (v0)'}
              </div>
              <span className="mira-small tabular">P_rx = {(currentRow.rx_dbm ?? 0).toFixed(1)} dBm</span>
            </div>
            {versionId === 'v1' && (
              <MiniSparkline
                values={marginSeries}
                color="#C45B2C"
                fill="rgba(196, 91, 44, 0.14)"
                cursorFrac={cursorFrac}
                refZero
              />
            )}
          </div>

          <div className="mira-metric-hero-card">
            <div className="mira-metric-hero-top">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Compass size={14} color="#6D3B82" /> Estado de sincronización
              </span>
              <span className={`mira-pill ${syncGood ? 'ok' : 'bad'}`}>
                {syncGood ? '✓ Enganche estable' : `${summary?.phase_slips_total ?? 0} deslizamientos`}
              </span>
            </div>
            <div className="mira-metric-hero-val-row">
              <div className="mira-metric-hero-val plum">
                {syncGood ? 'Sincronizado' : 'Pérdida dinámica'}
              </div>
              <span className="mira-small tabular">φ = {currentRow.phase_wrapped_rad.toFixed(2)} rad</span>
            </div>
            <MiniSparkline
              values={phaseWrapSeries}
              color="#6D3B82"
              fill="rgba(109, 59, 130, 0.14)"
              cursorFrac={cursorFrac}
              refZero
            />
          </div>

          <div className="mira-metric-hero-card">
            <div className="mira-metric-hero-top">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Activity size={14} color="#7A243C" /> Doppler geométrico
              </span>
              <span className="mira-pill ok">
                {Math.abs(currentRow.doppler_hz) < 1e-3 ? 'Punto medio' : approaching ? '↗ Acercamiento' : '↘ Alejamiento'}
              </span>
            </div>
            <div className="mira-metric-hero-val-row">
              <div className="mira-metric-hero-val wine tabular">
                {currentRow.doppler_hz >= 0 ? '+' : ''}{currentRow.doppler_hz.toFixed(1)} Hz
              </div>
              <span className="mira-small tabular">Δf_res = {currentRow.residual_doppler_hz.toFixed(2)} Hz</span>
            </div>
            <MiniSparkline
              values={dopplerSeries}
              color="#B84A27"
              fill="rgba(184, 74, 39, 0.14)"
              cursorFrac={cursorFrac}
              refZero
            />
          </div>
        </div>
      )}

      {/* Diagnóstico operativo separado */}
      <DecisionPanel versionId={versionId} params={params} summary={summary} currentRow={currentRow ?? null} />

      {/* Identidad científica, Pregunta Faro y ecuaciones del núcleo */}
      <div className="mira-identity-banner">
        <div className="mira-identity-main">
          <div className="mira-identity-kicker">
            <Radio size={13} />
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
