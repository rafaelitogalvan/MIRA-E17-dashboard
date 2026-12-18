import React, { useMemo, useState } from 'react';
import { Check, CloudRain } from 'lucide-react';
import { MathFormula } from '../components/MathFormula';
import { ScientificPlot } from '../components/ScientificPlot';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

export const AtmosphereGeometryPage: React.FC = () => {
  const { sweepData, iturP838Data, params, simData, timeIndex, simLoading, fetchIturP838, runSimulation } = useMiraStore();
  const [rainRateMmH, setRainRateMmH] = useState(25);
  const [tiltDeg, setTiltDeg] = useState(0);

  const currentRow = simData?.rows?.[timeIndex] ?? simData?.rows?.[0];

  const handleComputeP838 = async (nextRain = rainRateMmH, nextTilt = tiltDeg) => {
    setRainRateMmH(nextRain);
    setTiltDeg(nextTilt);
    await fetchIturP838(nextRain, nextTilt);
  };

  const handleApplyP838 = async () => {
    const gamma = iturP838Data?.point?.gamma_R_db_km;
    if (gamma == null) return;
    await runSimulation({ rain_db_km: Number(gamma.toFixed(2)) });
  };

  const rainCurveTraces = useMemo(() => {
    const rows = iturP838Data?.by_rain ?? [];
    return [
      {
        x: rows.map((r) => r.rain_rate_mm_h),
        y: rows.map((r) => r.gamma_H_db_km),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Polarización Horizontal γ_H [dB/km]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.2 },
      },
      {
        x: rows.map((r) => r.rain_rate_mm_h),
        y: rows.map((r) => r.gamma_V_db_km),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Polarización Vertical γ_V [dB/km]',
        line: { color: MIRA_PLOT_COLORS.purple, width: 2, dash: 'dash' as const },
      },
      {
        x: rows.map((r) => r.rain_rate_mm_h),
        y: rows.map((r) => r.gamma_R_db_km),
        type: 'scatter' as const,
        mode: 'markers' as const,
        name: `Activa (τ=${tiltDeg}°) [dB/km]`,
        marker: { color: MIRA_PLOT_COLORS.teal, size: 6 },
      },
    ];
  }, [iturP838Data, tiltDeg]);

  const freqCurveTraces = useMemo(() => {
    const rows = iturP838Data?.by_freq ?? [];
    return [
      {
        x: rows.map((r) => r.frequency_ghz),
        y: rows.map((r) => r.gamma_H_db_km),
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: 'γ_H(f) [dB/km]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2 },
        marker: { size: 5 },
      },
      {
        x: rows.map((r) => r.frequency_ghz),
        y: rows.map((r) => r.gamma_V_db_km),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'γ_V(f) [dB/km]',
        line: { color: MIRA_PLOT_COLORS.purple, width: 2, dash: 'dot' as const },
      },
    ];
  }, [iturP838Data]);

  const lossContribTraces = useMemo(() => {
    if (!currentRow) return [];
    const labels = ['Espacio libre (FSPL)', 'Gases (supuesto)', 'Lluvia', 'Obstáculo', 'Otras'];
    const vals = [
      currentRow.fspl_db ?? 0,
      currentRow.gas_loss_db ?? 0,
      currentRow.rain_loss_db ?? 0,
      currentRow.obstacle_loss_db ?? 0,
      currentRow.other_loss_db ?? 0,
    ];
    return [
      {
        x: labels,
        y: vals,
        type: 'bar' as const,
        name: 'Contribución [dB]',
        marker: {
          color: [
            MIRA_PLOT_COLORS.teal,
            MIRA_PLOT_COLORS.orange,
            MIRA_PLOT_COLORS.cobalt,
            MIRA_PLOT_COLORS.crimson,
            MIRA_PLOT_COLORS.slate,
          ],
        },
        text: vals.map((v) => `${v.toFixed(2)} dB`),
        textposition: 'auto' as const,
      },
    ];
  }, [currentRow]);

  const rainSweepTraces = useMemo(() => {
    const rows = sweepData?.rain_sweep ?? [];
    return [
      {
        x: rows.map((r) => r.rain_db_km),
        y: rows.map((r) => r.margin_closest_db),
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: 'Margen en máxima aproximación [dB]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.2 },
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

  const pt = iturP838Data?.point;

  return (
    <div className="mira-page-scroll">
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">Atmósfera y Potencia (Presupuesto RF e ITU-R P.838-3)</h1>
          <p className="mira-hero-sub">
            Implementación exacta de ITU-R P.838-3 (Tablas 1–4, 1–1000 GHz) para lluvia, descomposición de pérdidas y estado transparente de ITU-R P.676-13
          </p>
        </div>
      </div>

      {/* Presupuesto instantáneo + ecuación */}
      {currentRow && (
        <div className="mira-kpi-strip tabular">
          <div className="mira-kpi">
            <span>FSPL(d)</span>
            <strong>{(currentRow.fspl_db ?? 0).toFixed(2)} dB</strong>
          </div>
          <div className="mira-kpi">
            <span>A_gases (supuesto)</span>
            <strong>{(currentRow.gas_loss_db ?? 0).toFixed(2)} dB</strong>
          </div>
          <div className="mira-kpi">
            <span>A_lluvia</span>
            <strong>{(currentRow.rain_loss_db ?? 0).toFixed(2)} dB</strong>
          </div>
          <div className="mira-kpi">
            <span>L_total</span>
            <strong>{(currentRow.total_loss_db ?? 0).toFixed(2)} dB</strong>
          </div>
          <div className="mira-kpi">
            <span>Potencia Rx P_rx</span>
            <strong>{(currentRow.rx_dbm ?? 0).toFixed(2)} dBm</strong>
          </div>
          <div className="mira-kpi">
            <span>Margen M = P_rx − S_rx</span>
            <strong className={(currentRow.margin_db ?? 0) >= 0 ? 'txt-ok' : 'txt-bad'}>
              {(currentRow.margin_db ?? 0).toFixed(2)} dB
            </strong>
          </div>
        </div>
      )}

      {/* Módulo interactivo ITU-R P.838-3 + nota metodológica P.676-13 */}
      <div className="mira-card" style={{ padding: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div className="mira-section-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
              <CloudRain size={14} color="#BF4C24" /> Calculadora ITU-R P.838-3 (2005) · Atenuación específica por lluvia
            </div>
            <div className="mira-small">
              Tablas 1–4 de ajuste logarítmico gaussiano (1–1000 GHz) · Unidades: f en GHz, R en mm/h, γ_R en dB/km
            </div>
          </div>
          <button type="button" className="mira-btn mira-btn-primary" onClick={() => void handleApplyP838()} disabled={!pt}>
            <Check size={13} /> Aplicar γ_R = {pt ? pt.gamma_R_db_km.toFixed(2) : '—'} dB/km al enlace
          </button>
        </div>

        <div className="mira-grid-3" style={{ marginTop: 10 }}>
          <div className="mira-subbox">
            <label style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>Intensidad de lluvia R [mm/h]</label>
            <input
              type="number"
              className="mira-num-input"
              style={{ width: '100%' }}
              min={0}
              max={200}
              step={1}
              value={rainRateMmH}
              onChange={(e) => void handleComputeP838(Number(e.target.value), tiltDeg)}
            />
          </div>
          <div className="mira-subbox">
            <label style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>Polarización (ángulo τ)</label>
            <select
              className="mira-select"
              style={{ width: '100%' }}
              value={tiltDeg}
              onChange={(e) => void handleComputeP838(rainRateMmH, Number(e.target.value))}
            >
              <option value={0}>Horizontal (τ = 0°)</option>
              <option value={45}>Circular (τ = 45°)</option>
              <option value={90}>Vertical (τ = 90°)</option>
            </select>
          </div>
          <div className="mira-subbox tabular">
            <div><strong>k = {pt ? pt.k.toFixed(4) : '—'}</strong> · <strong>α = {pt ? pt.alpha.toFixed(4) : '—'}</strong></div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#BF4C24', marginTop: 4 }}>
              γ_R = {pt ? pt.gamma_R_db_km.toFixed(3) : '—'} dB/km a {(params.frequency_hz / 1e9).toFixed(0)} GHz
            </div>
          </div>
        </div>

        <div className="mira-formula-grid" style={{ marginTop: 8 }}>
          <MathFormula displayMode tex={String.raw`\gamma_R = k R^\alpha\;\;[\text{dB/km}],\qquad L_{\text{total}} = L_{\text{FS}} + A_{\text{gases}} + \gamma_R \frac{d}{1000} + L_{\text{obs}} + L_{\text{otros}}`} />
        </div>

        <div className="mira-info-strip" style={{ marginTop: 8 }}>
          <strong>Estado documentado de ITU-R P.676-13 (2022 · Gases):</strong> {iturP838Data?.p676_note?.reason ?? 'MIRA conserva γ_g configurable (10,5 dB/km ilustrativo a 300 GHz) hasta importar las 44 líneas de O2 y 35 de H2O del Anexo 1.'}
        </div>
      </div>

      <div className="mira-grid-2">
        <ScientificPlot
          title="1. ITU-R P.838-3: Atenuación γ_R frente a Tasa de Lluvia R"
          subtitle={`f_c = ${(params.frequency_hz / 1e9).toFixed(0)} GHz · Comparación H vs V y polarización activa`}
          data={rainCurveTraces}
          layout={miraPlotLayout('Tasa de lluvia R [mm/h]', 'Atenuación específica γ_R [dB/km]')}
          exportName="MIRA_ITUR_P838_lluvia"
          loading={!iturP838Data}
        />

        <ScientificPlot
          title="2. ITU-R P.838-3: Variación en Banda mmWave / sub-THz (10–400 GHz)"
          subtitle={`Para R = ${rainRateMmH} mm/h · Muestra la saturación por dispersión de Mie en sub-THz`}
          data={freqCurveTraces}
          layout={miraPlotLayout('Frecuencia f_c [GHz]', 'Atenuación específica γ_R [dB/km]')}
          exportName="MIRA_ITUR_P838_frecuencia"
          loading={!iturP838Data}
        />

        <ScientificPlot
          title="3. Contribuciones de Pérdida en el Instante Actual t"
          subtitle={`Desglose aditivo de L_total = ${(currentRow?.total_loss_db ?? 0).toFixed(2)} dB`}
          data={lossContribTraces}
          layout={miraPlotLayout('Componente de pérdida', 'Atenuación [dB]')}
          exportName="MIRA_contribucion_perdidas"
          loading={simLoading}
        />

        <ScientificPlot
          title="4. Sensibilidad del Margen M frente a γ_R en la Trayectoria"
          subtitle={`Operación actual γ_R = ${params.rain_db_km.toFixed(1)} dB/km · Línea crítica M = 0 dB`}
          data={rainSweepTraces}
          layout={miraPlotLayout('Atenuación por lluvia γ_R [dB/km]', 'Margen M [dB]', {
            shapes: [
              { type: 'line', x0: 0, x1: 80, y0: 0, y1: 0, line: { color: MIRA_PLOT_COLORS.crimson, width: 1.4, dash: 'dashdot' } },
            ],
          })}
          exportName="MIRA_sensibilidad_margen_lluvia"
          loading={simLoading && !sweepData}
        />
      </div>
    </div>
  );
};
