import React, { useMemo } from 'react';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

export const AtmosphereGeometryPage: React.FC = () => {
  const { sweepData, params, simLoading } = useMiraStore();

  const rainTraces = useMemo(() => {
    const rows = sweepData?.rain_sweep ?? [];
    return [
      {
        x: rows.map((r) => r.rain_db_km),
        y: rows.map((r) => r.margin_closest_db),
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: 'Margen en máxima aproximación [dB]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.3 },
        marker: { size: 5 },
      },
      {
        x: rows.map((r) => r.rain_db_km),
        y: rows.map((r) => r.margin_end_db),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Margen al final del horizonte [dB]',
        line: { color: MIRA_PLOT_COLORS.purple, width: 2, dash: 'dash' as const },
      },
    ];
  }, [sweepData]);

  const offsetMarginTraces = useMemo(() => {
    const rows = sweepData?.offset_sweep ?? [];
    return [
      {
        x: rows.map((r) => r.offset_m),
        y: rows.map((r) => r.margin_closest_db),
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: 'Margen M(t_ref) [dB]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.2 },
        marker: { size: 5 },
      },
      {
        x: rows.map((r) => r.offset_m),
        y: rows.map((r) => r.critical_gain_rad_s),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: 'Ganancia crítica estática K_c [rad/s]',
        line: { color: MIRA_PLOT_COLORS.purple, width: 2 },
      },
    ];
  }, [sweepData]);

  const lossBreakdownTraces = useMemo(() => {
    const rows = sweepData?.offset_sweep ?? [];
    return [
      {
        x: rows.map((r) => r.offset_m),
        y: rows.map((r) => r.fspl_db),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Pérdida en espacio libre FSPL [dB]',
        line: { color: MIRA_PLOT_COLORS.navy, width: 2 },
      },
      {
        x: rows.map((r) => r.offset_m),
        y: rows.map((r) => r.gas_loss_db),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: `Gases supuestos (γ_g=${params.gas_db_km} dB/km) [dB]`,
        line: { color: MIRA_PLOT_COLORS.orange, width: 2 },
      },
      {
        x: rows.map((r) => r.offset_m),
        y: rows.map((r) => r.rain_loss_db),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: `Lluvia supuesta (γ_R=${params.rain_db_km} dB/km) [dB]`,
        line: { color: MIRA_PLOT_COLORS.crimson, width: 2, dash: 'dash' as const },
      },
    ];
  }, [sweepData, params.gas_db_km, params.rain_db_km]);

  return (
    <div className="mira-page-scroll">
      <div className="mira-info-strip">
        <strong>Atmósfera y Geometría (Cálculo directo en p1_modelo/core.py):</strong> los barridos paramétricos muestran el impacto de la atenuación supuesta por lluvia γ_R y el despeje lateral b sobre el margen RF y la ganancia crítica del sincronizador. Los coeficientes atmosféricos son ilustrativos y no sustituyen tablas espectrales ITU-R completas.
      </div>

      <div className="mira-grid-2">
        <ScientificPlot
          title="1. Sensibilidad a Lluvia Supuesta γ_R [dB/km]"
          subtitle={`Operación actual: γ_R = ${params.rain_db_km.toFixed(1)} dB/km · Línea M = 0 dB`}
          data={rainTraces}
          layout={miraPlotLayout('Atenuación específica por lluvia γ_R [dB/km]', 'Margen M [dB]', {
            margin: { l: 58, r: 24, t: 54, b: 46 },
            shapes: [
              {
                type: 'line',
                x0: 0,
                x1: 80,
                y0: 0,
                y1: 0,
                line: { color: MIRA_PLOT_COLORS.crimson, width: 1.4, dash: 'dashdot' },
              },
              {
                type: 'line',
                x0: params.rain_db_km,
                x1: params.rain_db_km,
                y0: 0,
                y1: 1,
                yref: 'paper',
                line: { color: MIRA_PLOT_COLORS.navy, width: 1.4, dash: 'dot' },
              },
            ],
          })}
          exportName="MIRA_barrido_lluvia"
          loading={simLoading && !sweepData}
        />

        <ScientificPlot
          title="2. Compromiso Geométrico: Despeje b vs Margen y K_c"
          subtitle="A mayor b cae el margen RF pero también disminuye el gradiente Doppler máximo"
          data={offsetMarginTraces}
          layout={miraPlotLayout('Despeje lateral b [m]', 'Margen M [dB]', {
            margin: { l: 58, r: 58, t: 56, b: 46 },
            yaxis2: {
              title: { text: 'Ganancia crítica K_c [rad/s]', standoff: 8, font: { size: 11, color: MIRA_PLOT_COLORS.purple } },
              automargin: true,
              overlaying: 'y',
              side: 'right',
              showgrid: false,
            },
            shapes: [
              {
                type: 'line',
                x0: params.offset_m,
                x1: params.offset_m,
                y0: 0,
                y1: 1,
                yref: 'paper',
                line: { color: MIRA_PLOT_COLORS.navy, width: 1.4, dash: 'dot' },
              },
            ],
          })}
          exportName="MIRA_compromiso_despeje_b"
          loading={simLoading && !sweepData}
        />
      </div>

      <ScientificPlot
        title="3. Descomposición de Pérdidas por Distancia (FSPL vs Gases y Lluvia Supuestos)"
        subtitle={`f_c = ${(params.frequency_hz / 1e9).toFixed(0)} GHz · Evaluación directa en t_ref = ${(sweepData?.t_ref_s ?? 0).toFixed(2)} s`}
        data={lossBreakdownTraces}
        layout={miraPlotLayout('Despeje lateral b [m]', 'FSPL [dB]', {
          margin: { l: 58, r: 58, t: 56, b: 46 },
          yaxis2: {
            title: { text: 'Pérdida atmosférica [dB]', standoff: 8, font: { size: 11, color: MIRA_PLOT_COLORS.orange } },
            automargin: true,
            overlaying: 'y',
            side: 'right',
            showgrid: false,
          },
        })}
        exportName="MIRA_descomposicion_perdidas"
        height={320}
        loading={simLoading && !sweepData}
      />
    </div>
  );
};
