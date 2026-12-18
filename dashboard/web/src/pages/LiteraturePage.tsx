import React, { useState } from 'react';
import { CheckCircle2, Database, ExternalLink } from 'lucide-react';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

export const LiteraturePage: React.FC = () => {
  const { literatureData } = useMiraStore();
  const lit = literatureData as Record<string, any> | null;
  const [bandKey, setBandKey] = useState<'los_300' | 'nlos_300' | 'los_154' | 'nlos_154'>('los_300');

  if (!lit) {
    return (
      <div className="mira-page-scroll">
        <div className="mira-card" style={{ padding: 20 }}>Cargando módulo de contraste bibliográfico y experimental…</div>
      </div>
    );
  }

  const primary = lit.primary_model;
  const repro = primary.reproduction_test;
  const eqRows = primary.equivalence_table as any[];
  const secondary = lit.secondary_references as any[];
  const audit = lit.experimental_audit;
  const niigata = lit.niigata_validation as Record<string, any> | undefined;
  const activeBand = niigata?.bands?.[bandKey];
  const validRows = (activeBand?.rows ?? []).filter((r: any) => r.pl_meas_db !== null && r.pl_meas_db !== undefined);

  return (
    <div className="mira-page-scroll">
      {/* BLOQUE 1: Contraste Experimental Real Niigata 154 / 300 GHz */}
      {niigata && activeBand && (
        <div className="mira-card" style={{ padding: 14 }}>
          <div className="mira-plot-header" style={{ margin: '-14px -14px 12px', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div className="mira-plot-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Database size={14} /> Validación Experimental Real · Niigata University (154 / 300 GHz · arXiv:2509.10752)
              </div>
              <div className="mira-plot-sub">
                30 posiciones medidas en cañón urbano (23 LoS + 7 NLoS) frente a FSPL, MIRA (FSPL + gases), modelo CI/FI e ITU-R P.1411-13 ABG
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {([
                ['los_300', '300 GHz LoS (23 pts)'],
                ['nlos_300', '300 GHz NLoS (6 pts)'],
                ['los_154', '154 GHz LoS (23 pts)'],
                ['nlos_154', '154 GHz NLoS (7 pts)'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`mira-btn ${bandKey === key ? 'mira-btn-primary' : ''}`}
                  onClick={() => setBandKey(key)}
                >
                  {label}
                </button>
              ))}
              <span className="mira-pill ok">
                <CheckCircle2 size={12} /> Datos reales integrados
              </span>
            </div>
          </div>

          <div className="mira-grid-3" style={{ marginBottom: 12 }}>
            <div className="mira-metric-hero-card" style={{ padding: 10 }}>
              <div className="mira-small">RMSE vs FSPL / MIRA (FSPL + gases)</div>
              <div className="mira-metric-hero-val tabular" style={{ fontSize: 18 }}>
                {activeBand.metrics.fspl.rmse_db.toFixed(2)} dB / {activeBand.metrics.mira_fspl_gas.rmse_db.toFixed(2)} dB
              </div>
              <div className="mira-small tabular">Sesgo medio medido − FSPL: {activeBand.metrics.fspl.bias_db >= 0 ? '+' : ''}{activeBand.metrics.fspl.bias_db.toFixed(2)} dB</div>
            </div>
            <div className="mira-metric-hero-card" style={{ padding: 10 }}>
              <div className="mira-small">RMSE Modelo CI / FI (Tabla II Niigata)</div>
              <div className="mira-metric-hero-val tabular" style={{ fontSize: 18 }}>
                {activeBand.metrics.ci_model.rmse_db.toFixed(2)} dB / {activeBand.metrics.fi_model.rmse_db.toFixed(2)} dB
              </div>
              <div className="mira-small tabular">ITU-R P.1411-13 ABG RMSE: {activeBand.metrics.itur_p1411_abg.rmse_db.toFixed(2)} dB</div>
            </div>
            <div className="mira-metric-hero-card" style={{ padding: 10 }}>
              <div className="mira-small">Escenario físico medido</div>
              <div className="mira-metric-hero-val" style={{ fontSize: 15 }}>
                {activeBand.freq_ghz} GHz · {activeBand.scenario} ({activeBand.valid_points}/{activeBand.total_points} válidos)
              </div>
              <div className="mira-small">Tx h = 3,0 m · Rx h = 1,2 m · Bocinas 25,8–26,4 dBi</div>
            </div>
          </div>

          <ScientificPlot
            title={`Pérdida omnidireccional medida vs modelos · ${activeBand.freq_ghz} GHz ${activeBand.scenario} (Niigata)`}
            subtitle="Mediciones reales PerPoint_PL (arXiv:2509.10752) comparadas con MIRA (FSPL + gases), FSPL, ajuste FI y referencia ITU-R P.1411-13 ABG"
            height={330}
            data={[
              {
                x: validRows.map((r: any) => r.distance_m),
                y: validRows.map((r: any) => r.pl_meas_db),
                text: validRows.map((r: any) => r.rx_id),
                type: 'scatter',
                mode: 'markers',
                name: 'Medido Niigata (PL_omni)',
                marker: { color: MIRA_PLOT_COLORS.orange, size: 8.5, line: { width: 1, color: '#FFFFFF' } },
              },
              {
                x: validRows.map((r: any) => r.distance_m),
                y: validRows.map((r: any) => r.mira_pl_db),
                type: 'scatter',
                mode: 'lines',
                name: 'MIRA (FSPL + gases)',
                line: { color: MIRA_PLOT_COLORS.teal, width: 2.3 },
              },
              {
                x: validRows.map((r: any) => r.distance_m),
                y: validRows.map((r: any) => r.fspl_db),
                type: 'scatter',
                mode: 'lines',
                name: 'FSPL teórico',
                line: { color: MIRA_PLOT_COLORS.slate, width: 1.6, dash: 'dash' },
              },
              {
                x: validRows.map((r: any) => r.distance_m),
                y: validRows.map((r: any) => r.fi_pl_db),
                type: 'scatter',
                mode: 'lines',
                name: 'Ajuste FI (Tabla II)',
                line: { color: MIRA_PLOT_COLORS.emerald, width: 2 },
              },
              {
                x: validRows.map((r: any) => r.distance_m),
                y: validRows.map((r: any) => r.abg_pl_db),
                type: 'scatter',
                mode: 'lines',
                name: 'ITU-R P.1411-13 ABG',
                line: { color: MIRA_PLOT_COLORS.purple, width: 1.8, dash: 'dot' },
              },
            ]}
            layout={miraPlotLayout('Distancia Tx–Rx d [m]', 'Pérdida de trayectoria PL_omni [dB]')}
            exportName={`MIRA_Niigata_${bandKey}`}
          />
        </div>
      )}

      {/* BLOQUE 2: Cita verificada y prueba de reproducción Adler (1946) */}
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
              line: { color: MIRA_PLOT_COLORS.orange, width: 2.3 },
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
            <div className="mira-plot-title">Referencias Atmosféricas y Canal Sub-THz</div>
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
            <div className="mira-plot-title">Auditoría Experimental · Niigata 154 / 300 GHz</div>
            <span className="mira-pill ok"><CheckCircle2 size={12} /> Validado</span>
          </div>
          <p className="mira-small" style={{ marginTop: 0 }}>
            <strong>Fuente oficial:</strong> {audit.source_name} (
            <a href={audit.url} target="_blank" rel="noreferrer" className="mira-link">
              arXiv:2509.10752 <ExternalLink size={11} />
            </a>
            )
          </p>
          <p className="mira-small" style={{ marginBottom: 0 }}>{audit.reason}</p>
        </div>
      </div>
    </div>
  );
};
