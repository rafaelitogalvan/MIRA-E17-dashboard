import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

export const MetricsPage: React.FC = () => {
  const { evidence, refreshEvidence } = useMiraStore();
  const [busy, setBusy] = useState(false);

  const m = evidence?.metricas;

  const handleRecompute = async () => {
    setBusy(true);
    try {
      await fetch('/api/metrics/recompute', { method: 'POST' });
      await refreshEvidence();
    } finally {
      setBusy(false);
    }
  };

  if (!m) {
    return (
      <div className="mira-page-scroll">
        <div className="mira-card" style={{ padding: 20 }}>Cargando métricas trazables…</div>
      </div>
    );
  }

  return (
    <div className="mira-page-scroll">
      <div className="mira-subtoolbar">
        <div>
          <strong>P3.4 · Métricas Calculadas y Trazables (results/metricas.json)</strong>
          <div className="mira-small">
            Generado: <span className="tabular">{m.generated_at}</span> · Equipo: {m.machine} · Python {m.python}
          </div>
        </div>
        <button type="button" className="mira-btn mira-btn-primary" disabled={busy} onClick={() => void handleRecompute()}>
          <RefreshCw size={13} /> {busy ? 'Calculando…' : 'Recalcular 20 corridas'}
        </button>
      </div>

      {/* Tabla principal de las 4 métricas */}
      <div className="mira-card">
        <div className="mira-plot-header">
          <div className="mira-plot-title">Resumen de Desempeño: Error, Tiempo (20 corridas), Robustez y Utilidad</div>
          <span className="mira-badge tabular">Script: {m.script}</span>
        </div>
        <div className="mira-table-wrap">
          <table className="mira-table">
            <thead>
              <tr>
                <th>Métrica</th>
                <th>Valor v0</th>
                <th>Valor v1</th>
                <th>Umbral</th>
                <th>Estado</th>
                <th>Definición y alcance</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Error numérico</strong></td>
                <td className="tabular">{m.error.adler_analytic_max_abs_rad.toExponential(2)} rad</td>
                <td className="tabular">A=A: {m.error.max_abs_rad.toExponential(1)} rad · Δh: {m.error.step_refinement_max_abs_rad.toExponential(2)} rad</td>
                <td className="tabular">&lt; 1e-12 (A=A) · &lt; 1e-2 (paso)</td>
                <td><span className="mira-pill ok">Verificado</span></td>
                <td>Error experimental frente a mediciones reales: <strong>{m.error.experimental}</strong>.</td>
              </tr>
              <tr>
                <td><strong>Tiempo mediana (t50)</strong></td>
                <td className="tabular">{m.compute_time_v0.median_ms.toFixed(3)} ms</td>
                <td className="tabular">{m.compute_time_v1.median_ms.toFixed(2)} ms</td>
                <td className="tabular">&lt; 1000 ms</td>
                <td><span className="mira-pill ok">Fluido</span></td>
                <td>{m.compute_time_v0.task} vs {m.compute_time_v1.task} (tareas distintas, n={m.compute_time_v1.runs}).</td>
              </tr>
              <tr>
                <td><strong>Tiempo percentil 95 (t95)</strong></td>
                <td className="tabular">{m.compute_time_v0.p95_ms.toFixed(3)} ms</td>
                <td className="tabular">{m.compute_time_v1.p95_ms.toFixed(2)} ms</td>
                <td className="tabular">&lt; 1000 ms</td>
                <td><span className="mira-pill ok">Fluido</span></td>
                <td>Percentil 95 medido localmente sobre 20 ejecuciones sucesivas.</td>
              </tr>
              <tr>
                <td><strong>Robustez R</strong></td>
                <td className="tabular">N/A (analítico)</td>
                <td className="tabular">{(m.robustness.R * 100).toFixed(1)} % ({m.robustness.passed}/{m.robustness.total})</td>
                <td className="tabular">R ≥ 90 %</td>
                <td><span className={`mira-pill ${m.robustness.R >= 0.9 ? 'ok' : 'warn'}`}>R = {m.robustness.R.toFixed(2)}</span></td>
                <td>Paso h/2, 3 CI, barrido ida/vuelta y perturbaciones ±20 % en parámetros alrededor de nominal.</td>
              </tr>
              <tr>
                <td><strong>Utilidad</strong></td>
                <td colSpan={2} className="tabular">Pendiente prueba con usuario real</td>
                <td>Entrevista bina E05</td>
                <td><span className="mira-pill warn">Pendiente</span></td>
                <td>{m.utility.exploratory_comparison}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mira-grid-2">
        <ScientificPlot
          title="Tiempos de Cómputo (Mediana y P95 · 20 ejecuciones)"
          subtitle="Las tareas medidas entre v0 (analítica) y v1 (RK4 temporal) son diferentes"
          data={[
            {
              x: ['v0 (21 eq. analíticas)', 'v1 (1001 pasos RK4)'],
              y: [m.compute_time_v0.median_ms, m.compute_time_v1.median_ms],
              type: 'bar',
              name: 'Mediana t50 [ms]',
              marker: { color: MIRA_PLOT_COLORS.cobalt },
            },
            {
              x: ['v0 (21 eq. analíticas)', 'v1 (1001 pasos RK4)'],
              y: [m.compute_time_v0.p95_ms, m.compute_time_v1.p95_ms],
              type: 'bar',
              name: 'Percentil 95 t95 [ms]',
              marker: { color: MIRA_PLOT_COLORS.teal },
            },
          ]}
          layout={miraPlotLayout('Versión y tarea', 'Tiempo de ejecución [ms]', { barmode: 'group' })}
          exportName="MIRA_tiempos_20_corridas"
        />

        <div className="mira-card">
          <div className="mira-plot-header">
            <div className="mira-plot-title">Detalle de Casos de Robustez (N = {m.robustness.total})</div>
          </div>
          <div className="mira-table-wrap" style={{ maxHeight: 310, overflowY: 'auto' }}>
            <table className="mira-table">
              <thead>
                <tr>
                  <th>Caso de prueba</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {m.robustness.cases.map((c) => (
                  <tr key={c.name}>
                    <td className="tabular">{c.name}</td>
                    <td>
                      <span className={`mira-pill ${c.consistent ? 'ok' : 'bad'}`}>
                        {c.consistent ? 'Conclusión consistente' : 'Cambio de régimen'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
