import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { MiraParams, SimRow, SimSummary } from '../types/mira';

interface DecisionPanelProps {
  versionId: 'v0' | 'v1';
  params: MiraParams;
  summary: SimSummary | null;
  currentRow: SimRow | null;
}

function fmtIntervals(items: { start_s: number; end_s: number; duration_s: number }[]): string {
  if (!items.length) return 'Ninguno en el horizonte';
  return items
    .slice(0, 4)
    .map((iv) => `[${iv.start_s.toFixed(2)}, ${iv.end_s.toFixed(2)}] s (${iv.duration_s.toFixed(2)} s)`)
    .join(' · ') + (items.length > 4 ? ` (+${items.length - 4} más)` : '');
}

export const DecisionPanel: React.FC<DecisionPanelProps> = ({ versionId, params, summary, currentRow }) => {
  if (!summary || !currentRow) return null;

  const isV0 = versionId === 'v0';
  const powerOk = summary.power_ok_all_horizon;
  const syncOk = summary.sync_ok_last_20_percent;
  const staticOk = summary.static_threshold_ok_all;

  return (
    <div className="mira-card">
      <div className="mira-plot-header">
        <div>
          <div className="mira-plot-title">Diagnóstico Operativo Separado · Potencia vs Sincronización</div>
          <div className="mira-plot-sub">
            Todos los indicadores provienen de cálculos RK4 y balance RF del motor Python; ninguno es decorativo
          </div>
        </div>
        <span className={`mira-pill ${(!isV0 && !powerOk) || !syncOk ? 'bad' : 'ok'}`}>
          {isV0
            ? (syncOk ? 'v0: Sincronización OK (sin balance RF)' : 'v0: Pérdida de sincronización')
            : (powerOk && syncOk ? 'v1: Operación exploratoria OK' : 'v1: Condición límite o falla')}
        </span>
      </div>

      <div className="mira-decision-grid">
        {/* Tarjeta 1: Potencia suficiente */}
        <div className={`mira-state-card ${isV0 ? 'neutral' : powerOk ? 'ok' : 'bad'}`}>
          <div className="mira-state-head">
            {isV0 ? <Info size={16} /> : powerOk ? <CheckCircle2 size={16} /> : <ShieldAlert size={16} />}
            <strong>1. Potencia suficiente (M ≥ 0 dB)</strong>
          </div>
          {isV0 ? (
            <p className="mira-state-note">
              La versión <strong>v0</strong> estudia solo Doppler y fase; no evalúa pérdidas ni potencia recibida. Cambie a <strong>v1</strong> para evaluar el margen RF.
            </p>
          ) : (
            <>
              <div className="mira-state-kpi tabular">
                Margen mín: <strong>{summary.min_margin_db.toFixed(2)} dB</strong> · Instante: {(currentRow.margin_db ?? 0).toFixed(2)} dB
              </div>
              <div className="mira-state-meta">
                <span>Pérdida de margen: {summary.power_outage_pct.toFixed(1)} % del horizonte</span>
                <span>Intervalos M &lt; 0 dB: {fmtIntervals(summary.power_outage_intervals)}</span>
              </div>
            </>
          )}
        </div>

        {/* Tarjeta 2: Umbral estático vs Dinámica de sincronización */}
        <div className={`mira-state-card ${syncOk && staticOk ? 'ok' : syncOk ? 'warn' : 'bad'}`}>
          <div className="mira-state-head">
            {syncOk && staticOk ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <strong>2. Sincronización (Estático vs Dinámico)</strong>
          </div>
          <div className="mira-state-kpi tabular">
            Deslizamientos: <strong>{summary.phase_slips_total}</strong> total · Cola 20 %: <strong>{summary.phase_slips_last_20_percent}</strong> (|dφ/dt| ≤ {summary.max_phase_slope_last_20_percent_rad_s.toFixed(2)} rad/s)
          </div>
          <div className="mira-state-meta">
            <span>Régimen dinámico: <strong>{summary.dynamic_regime}</strong></span>
            <span>Umbral estático |2πΔf| ≤ K ({params.gain_rad_s} rad/s vs K_c = {summary.critical_gain_static_rad_s.toFixed(1)} rad/s)</span>
            <span>Intervalos fuera umbral estático: {fmtIntervals(summary.static_outage_intervals)}</span>
          </div>
        </div>
      </div>

      {/* Recomendaciones paramétricas y sus limitaciones explícitas */}
      <div className="mira-rec-box">
        <div className="mira-rec-title">Guía de decisión paramétrica y limitaciones explícitas</div>
        {summary.recommendations.map((rec, idx) => (
          <div key={idx} className="mira-rec-item">
            <div><strong>{rec.eje}:</strong> {rec.accion}</div>
            <div className="mira-rec-limit"><em>Limitación:</em> {rec.limitacion}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
