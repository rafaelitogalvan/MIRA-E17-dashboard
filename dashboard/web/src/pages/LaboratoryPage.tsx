import React, { useMemo, useState } from 'react';
import { Download, FileJson, FlaskConical, RefreshCw } from 'lucide-react';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

const TRACE_COLORS = [
  MIRA_PLOT_COLORS.cobalt,
  MIRA_PLOT_COLORS.teal,
  MIRA_PLOT_COLORS.purple,
  MIRA_PLOT_COLORS.orange,
  MIRA_PLOT_COLORS.crimson,
  MIRA_PLOT_COLORS.navy,
];

export const LaboratoryPage: React.FC = () => {
  const { labScenarios, fetchLaboratory, selectScenario } = useMiraStore();
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'nominal',
    'lluvia_intensa_supuesta',
    'alta_movilidad',
    'bloqueo',
    'potencia_insuficiente',
    'perdida_umbral_estatico',
  ]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const activeScenarios = labScenarios.filter((s) => selectedIds.includes(s.id));

  const marginTraces = useMemo(
    () =>
      activeScenarios.map((sc, idx) => ({
        x: sc.rows.map((r) => r.time_s),
        y: sc.rows.map((r) => r.margin_db ?? 0),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: sc.title,
        line: { color: TRACE_COLORS[idx % TRACE_COLORS.length], width: 2 },
      })),
    [activeScenarios],
  );

  const phaseTraces = useMemo(
    () =>
      activeScenarios.map((sc, idx) => ({
        x: sc.rows.map((r) => r.time_s),
        y: sc.rows.map((r) => r.phase_rad),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: sc.title,
        line: { color: TRACE_COLORS[idx % TRACE_COLORS.length], width: 2 },
      })),
    [activeScenarios],
  );

  const exportAllCsv = () => {
    if (!activeScenarios.length) return;
    const header = 'escenario,titulo,margen_min_db,margen_max_db,deslizamientos_total,potencia_ok,sinc_ok,regimen';
    const lines = activeScenarios.map((s) =>
      [
        s.id,
        `"${s.title}"`,
        s.summary.min_margin_db.toFixed(3),
        s.summary.max_margin_db.toFixed(3),
        s.summary.phase_slips_total,
        s.summary.power_ok_all_horizon,
        s.summary.sync_ok_last_20_percent,
        `"${s.summary.dynamic_regime}"`,
      ].join(','),
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'MIRA_laboratorio_escenarios.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportAllJson = () => {
    const blob = new Blob([JSON.stringify({ scenarios: activeScenarios }, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'MIRA_laboratorio_escenarios.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="mira-page-scroll">
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">Laboratorio Multi-Escenario</h1>
          <p className="mira-hero-sub">
            Comparación simultánea de los 6 escenarios reproducibles calculados en el motor Python y exportación consolidada CSV/JSON
          </p>
        </div>
        <div className="mira-subtoolbar-actions">
          <button type="button" className="mira-btn" onClick={() => void fetchLaboratory()}>
            <RefreshCw size={13} /> Recalcular lote
          </button>
          <button type="button" className="mira-btn" onClick={exportAllCsv}>
            <Download size={13} /> Exportar CSV
          </button>
          <button type="button" className="mira-btn mira-btn-primary" onClick={exportAllJson}>
            <FileJson size={13} /> Exportar JSON
          </button>
        </div>
      </div>

      {/* Selector múltiple de escenarios */}
      <div className="mira-card" style={{ padding: 12 }}>
        <div className="mira-section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <FlaskConical size={13} color="#BF4C24" /> Escenarios activos en comparación
        </div>
        <div className="mira-guided-steps">
          {labScenarios.map((sc) => {
            const active = selectedIds.includes(sc.id);
            return (
              <button
                key={sc.id}
                type="button"
                className={`mira-guided-pill ${active ? 'active' : ''}`}
                onClick={() => toggleId(sc.id)}
              >
                {active ? '✓ ' : ''}{sc.title}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mira-grid-2">
        <ScientificPlot
          title="1. Superposición de Margen de Potencia M(t) [dB]"
          subtitle="Diferencia entre escenarios despejados, lluvia intensa, potencia baja y bloqueo NLoS"
          data={marginTraces}
          layout={miraPlotLayout('Tiempo t [s]', 'Margen M(t) [dB]', {
            shapes: [
              { type: 'line', x0: -2, x1: 2, y0: 0, y1: 0, line: { color: MIRA_PLOT_COLORS.crimson, width: 1.4, dash: 'dashdot' } },
            ],
          })}
          exportName="MIRA_lab_margen"
          loading={!labScenarios.length}
        />

        <ScientificPlot
          title="2. Superposición de Fase Continua φ(t) [rad]"
          subtitle="Evidencia deslizamientos acumulados en alta movilidad y pérdida de umbral estático"
          data={phaseTraces}
          layout={miraPlotLayout('Tiempo t [s]', 'Fase continua φ(t) [rad]')}
          exportName="MIRA_lab_fase"
          loading={!labScenarios.length}
        />
      </div>

      {/* Tabla comparativa de escenarios */}
      <div className="mira-card">
        <div className="mira-plot-header">
          <div>
            <div className="mira-plot-title">Matriz Comparativa de Decisiones y Límites por Escenario</div>
            <div className="mira-plot-sub">Calculado directamente por GET /api/laboratory</div>
          </div>
        </div>
        <div className="mira-table-wrap" style={{ padding: 12 }}>
          <table className="mira-table">
            <thead>
              <tr>
                <th>Escenario</th>
                <th>Margen mín / máx [dB]</th>
                <th>Deslizamientos</th>
                <th>Potencia (M≥0)</th>
                <th>Sincronización</th>
                <th>Diagnóstico dinámico</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {labScenarios.map((sc) => (
                <tr key={sc.id}>
                  <td><strong>{sc.title}</strong></td>
                  <td className="tabular">{sc.summary.min_margin_db.toFixed(2)} / {sc.summary.max_margin_db.toFixed(2)} dB</td>
                  <td className="tabular">{sc.summary.phase_slips_total}</td>
                  <td>
                    <span className={`mira-pill ${sc.summary.power_ok_all_horizon ? 'ok' : 'bad'}`}>
                      {sc.summary.power_ok_all_horizon ? 'Suficiente' : 'Insuficiente'}
                    </span>
                  </td>
                  <td>
                    <span className={`mira-pill ${sc.summary.sync_ok_last_20_percent ? 'ok' : 'bad'}`}>
                      {sc.summary.sync_ok_last_20_percent ? 'Enganchado' : 'Pérdida'}
                    </span>
                  </td>
                  <td>{sc.summary.dynamic_regime}</td>
                  <td>
                    <button type="button" className="mira-btn" onClick={() => void selectScenario(sc.id)}>
                      Cargar en inspector
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
