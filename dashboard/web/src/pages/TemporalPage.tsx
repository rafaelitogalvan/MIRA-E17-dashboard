import React, { useMemo } from 'react';
import { DecisionPanel } from '../components/DecisionPanel';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

export const TemporalPage: React.FC = () => {
  const { params, versionId, simData, simLoading, timeIndex, setTimeIndex } = useMiraStore();
  const rows = simData?.rows ?? [];
  const currentRow = rows[timeIndex] ?? rows[0];
  const cursorT = currentRow?.time_s ?? 0;

  const ts = useMemo(() => rows.map((r) => r.time_s), [rows]);

  const handleClickTime = (xTime: number) => {
    if (!rows.length) return;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < rows.length; i++) {
      const d = Math.abs(rows[i].time_s - xTime);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    setTimeIndex(bestIdx);
  };

  const cursorShape = {
    type: 'line' as const,
    x0: cursorT,
    x1: cursorT,
    y0: 0,
    y1: 1,
    xref: 'x' as const,
    yref: 'paper' as const,
    line: { color: '#0b1c2a', width: 1.5, dash: 'dash' as const },
  };

  const dopplerData = useMemo(
    () => [
      {
        x: ts,
        y: rows.map((r) => r.doppler_hz),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Doppler geométrico f_D(t) [Hz]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2 },
      },
      {
        x: ts,
        y: rows.map((r) => r.residual_doppler_hz),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: `Doppler residual Δf(t) (ρ=${params.residual_fraction}) [Hz]`,
        line: { color: MIRA_PLOT_COLORS.teal, width: 2 },
      },
      {
        x: ts,
        y: rows.map((r) => r.distance_m ?? params.offset_m),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: 'Distancia d(t) [m]',
        line: { color: MIRA_PLOT_COLORS.orange, width: 1.8, dash: 'dot' as const },
      },
    ],
    [ts, rows, params.residual_fraction, params.offset_m],
  );

  const phaseData = useMemo(
    () => [
      {
        x: ts,
        y: rows.map((r) => r.phase_rad),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Fase continua φ(t) [rad]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.1 },
      },
      {
        x: ts,
        y: rows.map((r) => r.phase_wrapped_rad),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: 'Fase envuelta [-π, π) [rad]',
        line: { color: MIRA_PLOT_COLORS.amber, width: 1.6, dash: 'dash' as const },
      },
    ],
    [ts, rows],
  );

  const powerData = useMemo(
    () => [
      {
        x: ts,
        y: rows.map((r) => r.margin_db ?? 0),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Margen M(t) [dB]',
        line: { color: MIRA_PLOT_COLORS.teal, width: 2.2 },
      },
      {
        x: ts,
        y: rows.map((r) => r.rx_dbm ?? 0),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Potencia Rx P_rx(t) [dBm]',
        line: { color: MIRA_PLOT_COLORS.purple, width: 1.7, dash: 'dot' as const },
      },
      {
        x: ts,
        y: rows.map((r) => r.total_loss_db ?? 0),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: 'Pérdida total L_total(t) [dB]',
        line: { color: MIRA_PLOT_COLORS.crimson, width: 1.7 },
      },
    ],
    [ts, rows],
  );

  return (
    <div className="mira-page-scroll">
      <div className="mira-grid-2">
        <ScientificPlot
          title="1. Cinemática y Desplazamiento Doppler"
          subtitle="Clic sobre la gráfica para sincronizar el cursor temporal"
          data={dopplerData}
          layout={miraPlotLayout('Tiempo t [s]', 'Frecuencia [Hz]', {
            margin: { l: 58, r: 58, t: 62, b: 46 },
            shapes: [cursorShape],
            yaxis2: {
              title: { text: 'Distancia d [m]', standoff: 8, font: { size: 11, color: MIRA_PLOT_COLORS.orange } },
              automargin: true,
              overlaying: 'y',
              side: 'right',
              showgrid: false,
            },
          })}
          exportName="MIRA_doppler_distancia"
          loading={simLoading}
          onPointClick={handleClickTime}
        />

        <ScientificPlot
          title="2. Evolución de Fase Continua vs Envuelta"
          subtitle="Separación estricta entre deslizamiento acumulado φ(t) y fase principal [-π, π)"
          data={phaseData}
          layout={miraPlotLayout('Tiempo t [s]', 'Fase continua φ [rad]', {
            margin: { l: 58, r: 58, t: 56, b: 46 },
            shapes: [cursorShape],
            yaxis2: {
              title: { text: 'Fase envuelta [rad]', standoff: 8, font: { size: 11, color: MIRA_PLOT_COLORS.amber } },
              automargin: true,
              overlaying: 'y',
              side: 'right',
              range: [-3.4, 3.4],
              showgrid: false,
            },
          })}
          exportName="MIRA_fase_continua_envuelta"
          loading={simLoading}
          onPointClick={handleClickTime}
        />
      </div>

      {versionId === 'v1' ? (
        <ScientificPlot
          title="3. Balance de Potencia Recibida, Pérdida Total y Margen M(t)"
          subtitle="Línea de referencia M = 0 dB marca suficiencia operativa de potencia"
          data={powerData}
          layout={miraPlotLayout('Tiempo t [s]', 'Potencia [dBm] / Margen [dB]', {
            shapes: [
              cursorShape,
              {
                type: 'line',
                x0: ts[0] ?? 0,
                x1: ts[ts.length - 1] ?? 1,
                y0: 0,
                y1: 0,
                line: { color: '#c0264b', width: 1.4, dash: 'dashdot' },
              },
            ],
            yaxis2: {
              title: { text: 'Pérdida total [dB]', standoff: 8, font: { size: 11, color: MIRA_PLOT_COLORS.crimson } },
              automargin: true,
              overlaying: 'y',
              side: 'right',
              showgrid: false,
            },
            margin: { l: 58, r: 58, t: 56, b: 46 },
          })}
          exportName="MIRA_potencia_margen"
          height={320}
          loading={simLoading}
          onPointClick={handleClickTime}
        />
      ) : (
        <div className="mira-card" style={{ padding: 16 }}>
          <strong>Versión v0 activa:</strong> el modelo semilla v0 únicamente resuelve geometría Doppler y fase de Adler; no incluye cálculo de pérdidas ni margen de potencia recibida. Seleccione <strong>v1</strong> en el panel de parámetros para evaluar potencia.
        </div>
      )}

      <DecisionPanel versionId={versionId} params={params} summary={simData?.summary ?? null} currentRow={currentRow ?? null} />
    </div>
  );
};
