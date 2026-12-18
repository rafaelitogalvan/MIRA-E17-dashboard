import React, { useMemo } from 'react';
import { DecisionPanel } from '../components/DecisionPanel';
import { MathFormula } from '../components/MathFormula';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

export const SynchronizationPage: React.FC = () => {
  const { params, versionId, simData, timeIndex, simLoading, setTimeIndex } = useMiraStore();
  const rows = simData?.rows ?? [];
  const currentRow = rows[timeIndex] ?? rows[0];
  const summary = simData?.summary ?? null;
  const ts = rows.map((r) => r.time_s);

  const phasePlotData = useMemo(
    () => [
      {
        x: ts,
        y: rows.map((r) => r.phase_rad),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Fase continua φ(t) [rad]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.2 },
      },
      {
        x: ts,
        y: rows.map((r) => r.phase_wrapped_rad),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: 'Fase envuelta [-π, π) [rad]',
        line: { color: MIRA_PLOT_COLORS.purple, width: 1.8, dash: 'dash' as const },
      },
    ],
    [ts, rows],
  );

  const slopeEqPlotData = useMemo(
    () => [
      {
        x: ts,
        y: rows.map((r) => r.phase_slope_rad_s),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Pendiente dφ/dt [rad/s]',
        line: { color: MIRA_PLOT_COLORS.teal, width: 2.1 },
      },
      {
        x: ts,
        y: rows.map((r) => 2 * Math.PI * r.residual_doppler_hz),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Excitación 2πΔf_res(t) [rad/s]',
        line: { color: MIRA_PLOT_COLORS.orange, width: 1.8, dash: 'dot' as const },
      },
    ],
    [ts, rows],
  );

  const cursorShape = {
    type: 'line' as const,
    x0: currentRow?.time_s ?? 0,
    x1: currentRow?.time_s ?? 0,
    y0: 0,
    y1: 1,
    yref: 'paper' as const,
    line: { color: '#292229', width: 1.4, dash: 'dot' as const },
  };

  const phiEq = currentRow?.equilibrium_rad;
  const eigenvalue = phiEq != null ? -params.gain_rad_s * Math.cos(phiEq) : null;

  return (
    <div className="mira-page-scroll">
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">Sincronización Dinámica (Ecuación tipo Adler)</h1>
          <p className="mira-hero-sub">
            Separación estricta entre equilibrio estático para entrada constante (|2πΔf| ≤ K) y enganche dinámico bajo Doppler variable
          </p>
        </div>
      </div>

      <div className="mira-card" style={{ padding: 12 }}>
        <div className="mira-formula-grid">
          <MathFormula displayMode tex={String.raw`\frac{d\phi}{dt} = 2\pi\Delta f_{\text{res}}(t) - K\sin(\phi),\quad \phi_s = \arcsin\!\left(\frac{2\pi\Delta f}{K}\right)\;\;(|2\pi\Delta f|\le K),\quad \lambda = -K\cos(\phi_s)<0`} />
        </div>
        <div className="mira-info-strip" style={{ marginTop: 8 }}>
          <strong>Distinción estática vs dinámica:</strong> El criterio |2πΔf| ≤ K únicamente garantiza la existencia de equilibrio estable φ_s cuando Δf es constante. Cuando el receptor se desplaza (f_D(t) variable), transiciones rápidas cerca de |r| → 1 presentan relajación lenta y un cruce transitorio puede inducir deslizamientos de ciclo (2π rad) o recuperarse según la historia de fase previa.
        </div>
      </div>

      {currentRow && summary && (
        <div className="mira-kpi-strip tabular">
          <div className="mira-kpi">
            <span>Fase continua φ(t)</span>
            <strong>{currentRow.phase_rad.toFixed(3)} rad</strong>
          </div>
          <div className="mira-kpi">
            <span>Fase envuelta</span>
            <strong>{currentRow.phase_wrapped_rad.toFixed(3)} rad</strong>
          </div>
          <div className="mira-kpi">
            <span>Equilibrio instantáneo φ_s</span>
            <strong>{phiEq != null ? `${phiEq.toFixed(4)} rad` : 'No existe (|r|>1)'}</strong>
          </div>
          <div className="mira-kpi">
            <span>Valor propio local λ</span>
            <strong>{eigenvalue != null ? `${eigenvalue.toFixed(1)} s⁻¹` : 'N/A (deriva)'}</strong>
          </div>
          <div className="mira-kpi">
            <span>Deslizamientos totales</span>
            <strong>{summary.phase_slips_total} ciclos</strong>
          </div>
          <div className="mira-kpi">
            <span>Régimen dinámico</span>
            <strong>{summary.sync_ok_last_20_percent ? 'Estable en cola' : 'Pérdida / deslizamiento'}</strong>
          </div>
        </div>
      )}

      <div className="mira-grid-2">
        <ScientificPlot
          title="1. Fase Continua φ(t) vs Fase Envuelta [-π, π)"
          subtitle="La fase continua acumula deslizamientos de 2π; la fase envuelta muestra la retícula principal"
          data={phasePlotData}
          layout={miraPlotLayout('Tiempo t [s]', 'Fase continua φ [rad]', {
            margin: { l: 58, r: 58, t: 56, b: 46 },
            shapes: [cursorShape],
            yaxis2: {
              title: { text: 'Fase envuelta [rad]', standoff: 8, font: { size: 11, color: MIRA_PLOT_COLORS.purple } },
              automargin: true,
              overlaying: 'y',
              side: 'right',
              range: [-3.4, 3.4],
              showgrid: false,
            },
          })}
          exportName="MIRA_sincronizacion_fase"
          loading={simLoading}
          onPointClick={(xVal) => {
            const idx = rows.findIndex((r) => Math.abs(r.time_s - xVal) < params.step_s * 2);
            if (idx >= 0) setTimeIndex(idx);
          }}
        />

        <ScientificPlot
          title="2. Tasa de Fase dφ/dt y Excitación Doppler Residual"
          subtitle={`Banda umbral estático ±K = ±${params.gain_rad_s.toFixed(0)} rad/s`}
          data={slopeEqPlotData}
          layout={miraPlotLayout('Tiempo t [s]', 'Frecuencia angular [rad/s]', {
            margin: { l: 58, r: 22, t: 56, b: 46 },
            shapes: [
              cursorShape,
              { type: 'line', x0: ts[0] ?? 0, x1: ts[ts.length - 1] ?? 1, y0: params.gain_rad_s, y1: params.gain_rad_s, line: { color: MIRA_PLOT_COLORS.crimson, width: 1.2, dash: 'dash' } },
              { type: 'line', x0: ts[0] ?? 0, x1: ts[ts.length - 1] ?? 1, y0: -params.gain_rad_s, y1: -params.gain_rad_s, line: { color: MIRA_PLOT_COLORS.crimson, width: 1.2, dash: 'dash' } },
            ],
          })}
          exportName="MIRA_pendiente_adler"
          loading={simLoading}
        />
      </div>

      <DecisionPanel versionId={versionId} params={params} summary={summary} currentRow={currentRow ?? null} />
    </div>
  );
};
