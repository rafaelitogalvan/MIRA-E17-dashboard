import React, { useEffect, useState } from 'react';
import { MathFormula } from '../components/MathFormula';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';
import type { CompareResponse } from '../types/mira';

export const VersionsPage: React.FC = () => {
  const { versionsList, params, literatureData } = useMiraStore();
  const lit = literatureData as Record<string, any> | null;
  const [leftId, setLeftId] = useState('v0');
  const [rightId, setRightId] = useState('v1');
  const [cmp, setCmp] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const runCompare = async (l = leftId, r = rightId) => {
    setLoading(true);
    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ left_id: l, right_id: r, parameters: params }),
      });
      if (res.ok) {
        setCmp(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runCompare(leftId, rightId);
  }, [leftId, rightId, params]);

  return (
    <div className="mira-page-scroll">
      {/* Tabla de registro único M0 */}
      <div className="mira-card">
        <div className="mira-plot-header">
          <div>
            <div className="mira-plot-title">Registro Único de Versiones M0 (p1_modelo/versions.py)</div>
            <div className="mira-plot-sub">El selector A/B se llena dinámicamente desde /api/versions sin listas fijas en interfaz</div>
          </div>
          <span className="mira-badge tabular">{versionsList.length} versiones registradas</span>
        </div>
        <div className="mira-table-wrap">
          <table className="mira-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Semver</th>
                <th>Tipo</th>
                <th>Título</th>
                <th>Salidas</th>
                <th>Razón científica</th>
              </tr>
            </thead>
            <tbody>
              {versionsList.map((v) => (
                <tr key={v.id}>
                  <td className="tabular"><strong>{v.id}</strong></td>
                  <td className="tabular">{v.semver}</td>
                  <td>{v.kind === 'own' ? 'Propia' : 'Externa'}</td>
                  <td>{v.title}</td>
                  <td className="tabular">{(v.all_outputs ?? v.outputs).join(', ')}</td>
                  <td>{v.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Controles selector A / B */}
      <div className="mira-card" style={{ padding: 12 }}>
        <div className="mira-compare-bar">
          <div>
            <label>Versión A </label>
            <select className="mira-select" value={leftId} onChange={(e) => setLeftId(e.target.value)}>
              {versionsList.map((v) => (
                <option key={v.id} value={v.id}>{v.id} · {v.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Versión B </label>
            <select className="mira-select" value={rightId} onChange={(e) => setRightId(e.target.value)}>
              {versionsList.map((v) => (
                <option key={v.id} value={v.id}>{v.id} · {v.title}</option>
              ))}
            </select>
          </div>
          {cmp && (
            <div className="mira-compare-stat tabular">
              <span>Entradas idénticas: <strong>Sí</strong></span>
              <span>Dif. máx salidas comunes: <strong>{cmp.max_abs_common_diff.toExponential(3)}</strong></span>
            </div>
          )}
        </div>

        {cmp && (
          <div className="mira-grid-2" style={{ marginTop: 12 }}>
            <div className="mira-subbox">
              <strong>{cmp.left.id} — {cmp.left.meta.title}</strong>
              <p className="mira-small">{cmp.left.meta.changes}</p>
              <div className="mira-small"><strong>Solo en {cmp.left.id}:</strong> {cmp.left.only_outputs.length ? cmp.left.only_outputs.join(', ') : 'Ninguna'}</div>
              {(cmp.left.meta.equations_latex ?? []).map((eq, i) => (
                <div key={i} style={{ marginTop: 6 }}><MathFormula tex={eq} /></div>
              ))}
            </div>
            <div className="mira-subbox">
              <strong>{cmp.right.id} — {cmp.right.meta.title}</strong>
              <p className="mira-small">{cmp.right.meta.changes}</p>
              <div className="mira-small"><strong>Solo en {cmp.right.id}:</strong> {cmp.right.only_outputs.length ? cmp.right.only_outputs.join(', ') : 'Ninguna'}</div>
              {(cmp.right.meta.equations_latex ?? []).map((eq, i) => (
                <div key={i} style={{ marginTop: 6 }}><MathFormula tex={eq} /></div>
              ))}
            </div>
          </div>
        )}
      </div>

      {cmp && (
        <div className="mira-grid-2">
          <ScientificPlot
            title={`Comparación de fase continua · ${cmp.left.id} vs ${cmp.right.id}`}
            subtitle={`Salidas comunes: ${cmp.common_numeric_outputs.join(', ')}`}
            data={[
              {
                x: cmp.left.rows.map((r) => r.time_s),
                y: cmp.left.rows.map((r) => r.phase_rad),
                type: 'scatter',
                mode: 'lines',
                name: `${cmp.left.id}: φ(t) [rad]`,
                line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.2 },
              },
              {
                x: cmp.right.rows.map((r) => r.time_s),
                y: cmp.right.rows.map((r) => r.phase_rad),
                type: 'scatter',
                mode: 'lines',
                name: `${cmp.right.id}: φ(t) [rad]`,
                line: { color: MIRA_PLOT_COLORS.orange, width: 2, dash: 'dash' },
              },
            ]}
            layout={miraPlotLayout('Tiempo t [s]', 'Fase continua φ [rad]')}
            exportName="MIRA_comparacion_AB_fase"
            loading={loading}
          />

          <ScientificPlot
            title={`Salidas exclusivas de potencia (${cmp.right.id === 'v1' || cmp.left.id === 'v1' ? 'solo v1' : 'no presentes'})`}
            subtitle="v0 y lit-Adler1946 no calculan pérdidas ni margen RF"
            data={
              cmp.left.id === 'v1' || cmp.right.id === 'v1'
                ? [
                    {
                      x: (cmp.right.id === 'v1' ? cmp.right.rows : cmp.left.rows).map((r) => r.time_s),
                      y: (cmp.right.id === 'v1' ? cmp.right.rows : cmp.left.rows).map((r) => r.margin_db ?? 0),
                      type: 'scatter',
                      mode: 'lines',
                      name: 'v1: Margen M(t) [dB]',
                      line: { color: MIRA_PLOT_COLORS.teal, width: 2.2 },
                    },
                  ]
                : [
                    {
                      x: cmp.left.rows.map((r) => r.time_s),
                      y: cmp.left.rows.map((r) => r.doppler_hz),
                      type: 'scatter',
                      mode: 'lines',
                      name: `${cmp.left.id}: f_D(t) [Hz]`,
                      line: { color: MIRA_PLOT_COLORS.purple, width: 2 },
                    },
                  ]
            }
            layout={miraPlotLayout('Tiempo t [s]', cmp.left.id === 'v1' || cmp.right.id === 'v1' ? 'Margen M [dB]' : 'Doppler [Hz]')}
            exportName="MIRA_comparacion_AB_potencia"
            loading={loading}
          />
        </div>
      )}

      {/* Referencia bibliográfica reproducible */}
      <div className="mira-card" style={{ padding: 12 }}>
        <div className="mira-section-label">Referencia Bibliográfica Reproducible (lit-Adler1946)</div>
        <div className="mira-small">
          <strong>Cita APA:</strong> {lit?.primary_model?.citation_apa ?? 'Adler, R. (1946). A study of locking phenomena in oscillators. Proceedings of the IRE, 34(6), 351–357.'}
        </div>
        {lit?.primary_model?.reproduction_test && (
          <div className="mira-subbox tabular" style={{ marginTop: 8, fontSize: 11.5 }}>
            <strong>Verificación analítica vs RK4 ({lit.primary_model.reproduction_test.points_count} puntos en r ∈ [-0,9; 0,9]):</strong>{' '}
            error máx = {Number(lit.primary_model.reproduction_test.max_abs_error_rad).toExponential(3)} rad · tolerancia &lt; 1e-8 rad · Script: <code>p2_atlas/adler_reference.py</code>
          </div>
        )}
      </div>
    </div>
  );
};
