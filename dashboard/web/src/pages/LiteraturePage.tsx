import React from 'react';
import { CheckCircle2, ExternalLink, FileWarning } from 'lucide-react';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

export const LiteraturePage: React.FC = () => {
  const { literatureData } = useMiraStore();
  const lit = literatureData as Record<string, any> | null;

  if (!lit) {
    return (
      <div className="mira-page-scroll">
        <div className="mira-card" style={{ padding: 20 }}>Cargando módulo de contraste bibliográfico…</div>
      </div>
    );
  }

  const primary = lit.primary_model;
  const repro = primary.reproduction_test;
  const eqRows = primary.equivalence_table as any[];
  const secondary = lit.secondary_references as any[];
  const audit = lit.experimental_audit;

  return (
    <div className="mira-page-scroll">
      {/* Cita verificada y prueba de reproducción */}
      <div className="mira-card" style={{ padding: 14 }}>
        <div className="mira-plot-header" style={{ margin: '-14px -14px 12px' }}>
          <div>
            <div className="mira-plot-title">P3.3 · Contraste con Modelo Publicado ({primary.id})</div>
            <div className="mira-plot-sub">Cita completa APA 7 con DOI verificable y prueba automática de reproducción</div>
          </div>
          <span className={`mira-pill ${repro.passed ? 'ok' : 'bad'}`}>
            <CheckCircle2 size={12} /> {repro.passed ? 'Reproducción verificada' : 'Falla'}
          </span>
        </div>

        <p style={{ margin: '0 0 8px', lineHeight: 1.5 }}>
          <strong>Cita completa:</strong> {primary.citation_apa}{' '}
          <a href={`https://doi.org/${primary.doi}`} target="_blank" rel="noreferrer" className="mira-link">
            Abrir DOI <ExternalLink size={12} />
          </a>
        </p>
        <p className="mira-small" style={{ margin: 0 }}>
          {repro.description} · Error absoluto máximo observado:{' '}
          <strong className="tabular">{Number(repro.max_abs_error_rad).toExponential(3)} rad</strong> (tolerancia{' '}
          <span className="tabular">{Number(repro.tolerance_rad).toExponential(1)} rad</span>).
        </p>
      </div>

      <div className="mira-grid-2">
        <ScientificPlot
          title="Reproducción Adler (1946): φ_s = arcsin(r) vs RK4"
          subtitle="19 puntos para r ∈ [-0,9; 0,9] · Coincidencia analítica-numérica sin digitalización de figura"
          data={[
            {
              x: repro.rows.map((r: any) => r.r),
              y: repro.rows.map((r: any) => r.equilibrium_rad),
              type: 'scatter',
              mode: 'lines',
              name: 'Exacta arcsin(r)',
              line: { color: MIRA_PLOT_COLORS.navy, width: 2.2 },
            },
            {
              x: repro.rows.map((r: any) => r.r),
              y: repro.rows.map((r: any) => r.rk4_final_rad),
              type: 'scatter',
              mode: 'markers',
              name: 'RK4 (K=1, T=50)',
              marker: { color: MIRA_PLOT_COLORS.teal, size: 7 },
            },
          ]}
          layout={miraPlotLayout('r = 2πΔf / K', 'Equilibrio estable φ_s [rad]')}
          exportName="MIRA_Adler1946_reproduccion"
        />

        <div className="mira-card">
          <div className="mira-plot-header">
            <div className="mira-plot-title">Tabla de Equivalencias entre Literatura y MIRA</div>
          </div>
          <div className="mira-table-wrap">
            <table className="mira-table">
              <thead>
                <tr>
                  <th>Variable Adler (1946)</th>
                  <th>Unidad</th>
                  <th>Variable MIRA</th>
                  <th>Unidad</th>
                  <th>Supuesto y límite</th>
                </tr>
              </thead>
              <tbody>
                {eqRows.map((row, i) => (
                  <tr key={i}>
                    <td className="tabular">{row.lit_var}</td>
                    <td>{row.lit_unit}</td>
                    <td className="tabular">{row.mira_var}</td>
                    <td>{row.mira_unit}</td>
                    <td>{row.assumption}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Referencias atmosféricas y auditoría Niigata */}
      <div className="mira-grid-2">
        <div className="mira-card" style={{ padding: 14 }}>
          <div className="mira-plot-header" style={{ margin: '-14px -14px 10px' }}>
            <div className="mira-plot-title">Referencias Atmosféricas (Estado de Implementación)</div>
          </div>
          {secondary.map((ref) => (
            <div key={ref.id} className="mira-audit-item">
              <strong>{ref.citation}</strong>
              <p className="mira-small">{ref.status}</p>
            </div>
          ))}
        </div>

        <div className="mira-card" style={{ padding: 14 }}>
          <div className="mira-plot-header" style={{ margin: '-14px -14px 10px' }}>
            <div className="mira-plot-title">Auditoría Experimental · Niigata 300 GHz</div>
            <span className="mira-pill warn"><FileWarning size={12} /> Pendiente</span>
          </div>
          <p className="mira-small" style={{ marginTop: 0 }}>
            <strong>Fuente localizada:</strong> {audit.source_name} (
            <a href={audit.url} target="_blank" rel="noreferrer" className="mira-link">
              sitio oficial
            </a>
            )
          </p>
          <p className="mira-small" style={{ marginBottom: 0 }}>{audit.reason}</p>
        </div>
      </div>
    </div>
  );
};
