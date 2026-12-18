import React from 'react';
import { MathFormula } from '../components/MathFormula';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

const AtlasMetaStrip: React.FC<{ item: Record<string, any> }> = ({ item }) => (
  <div className="mira-subbox" style={{ padding: '8px 10px', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
    {item.equation_tex && (
      <div className="mira-math-block" style={{ padding: '4px 8px' }}>
        <MathFormula tex={String(item.equation_tex)} />
      </div>
    )}
    <div><strong>Parámetros:</strong> {item.parameters_summary}</div>
    <div><strong>Interpretación:</strong> {item.interpretation}</div>
    <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, color: '#61505D' }}>
      <span><strong>Versión:</strong> {item.version_ref}</span>
      <span><strong>Prueba:</strong> {item.test_ref}</span>
    </div>
  </div>
);

export const AtlasPage: React.FC = () => {
  const { atlasData, params, simData, timeIndex } = useMiraStore();
  const a = atlasData as Record<string, any> | null;

  const currentRow = simData?.rows?.[timeIndex];
  const currentDf = currentRow?.residual_doppler_hz ?? 0;

  if (!a) {
    return (
      <div className="mira-page-scroll">
        <div className="mira-card" style={{ padding: 20 }}>Cargando láminas del Atlas desde el núcleo Python…</div>
      </div>
    );
  }

  const a01 = a.A01;
  const a02 = a.A02;
  const a03 = a.A03;
  const a04 = a.A04;
  const a05 = a.A05;
  const a06 = a.A06;

  return (
    <div className="mira-page-scroll">
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">Atlas Dinámico Regenerable (A01–A06)</h1>
          <p className="mira-hero-sub">
            Galería interactiva calculada en Python (p2_atlas/atlas.py) con ID, ecuación, parámetros, interpretación, versión y prueba vinculada
          </p>
        </div>
      </div>

      <div className="mira-grid-2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ScientificPlot
            title={a01.title}
            subtitle={`Error máx deriva (ventana finita): ${Number(a01.max_drift_error).toExponential(3)} · Histéresis |r|<0.95: ${Number(a01.max_hysteresis_locked_rad).toExponential(2)} rad`}
            data={[
              { x: a01.r, y: a01.drift_exact, type: 'scatter', mode: 'lines', name: 'Analítica exacta', line: { color: MIRA_PLOT_COLORS.navy, width: 2 } },
              { x: a01.r, y: a01.drift_numeric, type: 'scatter', mode: 'markers', name: 'RK4 numérico', marker: { color: MIRA_PLOT_COLORS.cobalt, size: 5 } },
            ]}
            layout={miraPlotLayout('Parámetro normalizado r = 2πΔf / K', 'Deriva media normalizada')}
            exportName="MIRA_A01_deriva"
          />
          <AtlasMetaStrip item={a01} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ScientificPlot
            title="A01b · Barridos de ida y vuelta (ausencia de histéresis)"
            subtitle="Continuación en r ∈ [-1,4; 1,4]; la coincidencia en |r|<1 confirma ausencia de biestabilidad"
            data={[
              { x: a01.sweep_r, y: a01.sweep_forward_rad, type: 'scatter', mode: 'lines+markers', name: 'Barrido ida', line: { color: MIRA_PLOT_COLORS.teal, width: 2 }, marker: { size: 4 } },
              { x: a01.sweep_r, y: a01.sweep_backward_rad, type: 'scatter', mode: 'lines', name: 'Barrido vuelta', line: { color: MIRA_PLOT_COLORS.orange, width: 1.8, dash: 'dash' } },
            ]}
            layout={miraPlotLayout('r = 2πΔf / K', 'Fase envuelta final [rad]')}
            exportName="MIRA_A01b_ida_vuelta"
          />
          <AtlasMetaStrip item={{ ...a01, parameters_summary: 'Barrido ascendente/descendente en r ∈ [-1,4; 1,4]', interpretation: 'Diferencia máxima < 1e-11 rad en región enganchada confirma ausencia de ciclos histéricos.' }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ScientificPlot
            title={a02.title}
            subtitle={`Convergencia a φ_s = arcsin(0,5) ≈ ${Number(a02.target_eq_r05_rad).toFixed(4)} rad desde φ₀ ∈ {-1,5; 0; +1,5}`}
            data={(a02.ci_series as any[]).map((s, idx) => ({
              x: s.t_norm,
              y: s.phi_rad,
              type: 'scatter' as const,
              mode: 'lines' as const,
              name: `φ₀ = ${s.phi0_rad} rad (err=${Number(s.final_error_rad).toExponential(1)})`,
              line: { color: [MIRA_PLOT_COLORS.cobalt, MIRA_PLOT_COLORS.teal, MIRA_PLOT_COLORS.orange][idx], width: 2 },
            }))}
            layout={miraPlotLayout('Tiempo normalizado Kt', 'Fase φ [rad]')}
            exportName="MIRA_A02_3CI"
          />
          <AtlasMetaStrip item={a02} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ScientificPlot
            title={a03.title}
            subtitle="Fronteras analíticas codim-1 K = 2π|Δf| (sin punto codim-2) + punto operativo actual"
            data={[
              {
                x: a03.df_hz,
                y: a03.k_rad_s,
                z: a03.locked_grid,
                type: 'heatmap',
                colorscale: [[0, '#F5D4DC'], [1, '#F5E4D6']],
                showscale: false,
                hovertemplate: 'Δf=%{x} Hz<br>K=%{y} rad/s<extra></extra>',
              },
              {
                x: a03.df_hz,
                y: a03.boundary_k_rad_s,
                type: 'scatter',
                mode: 'lines',
                name: 'Frontera K = 2π|Δf|',
                line: { color: MIRA_PLOT_COLORS.crimson, width: 2.2, dash: 'dash' },
              },
              {
                x: [currentDf],
                y: [params.gain_rad_s],
                type: 'scatter',
                mode: 'markers',
                name: 'Punto operativo actual',
                marker: { color: '#292229', size: 11, symbol: 'diamond', line: { color: '#ffffff', width: 1.5 } },
              },
            ]}
            layout={miraPlotLayout('Doppler residual Δf [Hz]', 'Ganancia K [rad/s]')}
            exportName="MIRA_A03_plano_parametrico"
          />
          <AtlasMetaStrip item={a03} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ScientificPlot
            title={a04.title}
            subtitle="Barrido físico del despeje b frente a obstáculo en (0, 50) m"
            data={[
              { x: a04.offset_b_m, y: a04.blocked_horizon_pct, type: 'scatter', mode: 'lines+markers', name: '% horizonte obstruido (2D)', line: { color: MIRA_PLOT_COLORS.purple, width: 2 } },
            ]}
            layout={miraPlotLayout('Distancia lateral b [m]', 'Fracción obstruida [%]')}
            exportName="MIRA_A04_bloqueo_b"
          />
          <AtlasMetaStrip item={a04} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ScientificPlot
            title={a05.title}
            subtitle={`Convergencia RK4: |φ(h=1 ms) − φ(h=0,5 ms)| máx = ${Number(a05.step_convergence.max_diff_h2_vs_h4_rad).toExponential(3)} rad`}
            data={(a05.regimes as any[]).map((reg, idx) => ({
              x: reg.t_norm,
              y: reg.phase_rad,
              type: 'scatter' as const,
              mode: 'lines' as const,
              name: reg.label,
              line: { color: [MIRA_PLOT_COLORS.teal, MIRA_PLOT_COLORS.amber, MIRA_PLOT_COLORS.crimson][idx], width: 2 },
            }))}
            layout={miraPlotLayout('Tiempo normalizado Kt', 'Fase sin envolver [rad]')}
            exportName="MIRA_A05_regimenes"
          />
          <AtlasMetaStrip item={a05} />
        </div>
      </div>

      <div className="mira-grid-2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ScientificPlot
            title="A06a · Margen vs distancia bajo atenuación atmosférica (300 GHz)"
            subtitle="γ_g = 10,5 dB/km ilustrativo + γ_R variable; ver Atmósfera para ITU-R P.838-3 completo"
            data={(a06.atmosphere_curves as any[]).map((rc, idx) => ({
              x: a06.distance_m,
              y: rc.margin_db,
              type: 'scatter' as const,
              mode: 'lines' as const,
              name: rc.label,
              line: { color: [MIRA_PLOT_COLORS.cobalt, MIRA_PLOT_COLORS.teal, MIRA_PLOT_COLORS.orange, MIRA_PLOT_COLORS.crimson][idx], width: 2 },
            }))}
            layout={miraPlotLayout('Distancia Tx–Rx [m]', 'Margen de potencia M [dB]')}
            exportName="MIRA_A06a_atmosfera"
          />
          <AtlasMetaStrip item={a06} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <ScientificPlot
            title="A06b · Archivo legado Simulink vs ode45 (r = 0,5)"
            subtitle={`Ejecución archivada MATLAB R2026b (legado/) · Err máx = ${Number(a06.simulink_archive.max_abs_err_rad).toExponential(3)} rad · RMSE = ${Number(a06.simulink_archive.rmse_rad).toExponential(3)} rad`}
            data={[
              { x: a06.simulink_archive.t, y: a06.simulink_archive.simulink, type: 'scatter', mode: 'lines', name: 'Simulink (archivado)', line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.2 } },
              { x: a06.simulink_archive.t, y: a06.simulink_archive.ode45, type: 'scatter', mode: 'lines', name: 'MATLAB ode45 (archivado)', line: { color: MIRA_PLOT_COLORS.crimson, width: 1.8, dash: 'dash' } },
            ]}
            layout={miraPlotLayout('Tiempo normalizado Kt', 'Fase φ [rad]')}
            exportName="MIRA_A06b_simulink_ode45"
          />
          <AtlasMetaStrip item={{ ...a06, parameters_summary: 'Archivo legado/matlab/resultados/comparacion_simulink_ode45.csv (no reejecutado localmente)', interpretation: 'Coincidencia numérica Simulink frente a ode45 verificada en MATLAB R2026b.' }} />
        </div>
      </div>
    </div>
  );
};
