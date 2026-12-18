import React, { useMemo } from 'react';
import { Sliders } from 'lucide-react';
import { ScientificPlot } from '../components/ScientificPlot';
import { Scene2DAndReticle } from '../components/Scene2DAndReticle';
import { MIRA_PLOT_COLORS, miraPlotLayout } from '../lib/plotTheme';
import { useMiraStore } from '../store/useMiraStore';

export const GeometryMobilityPage: React.FC = () => {
  const { params, versionId, simData, timeIndex, simLoading, setParam, setTimeIndex, runSimulation } = useMiraStore();
  const rows = simData?.rows ?? [];
  const currentRow = rows[timeIndex] ?? rows[0];
  const ts = rows.map((r) => r.time_s);

  const radialTraces = useMemo(
    () => [
      {
        x: ts,
        y: rows.map((r) => r.radial_speed_m_s ?? 0),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Velocidad radial v_r(t) [m/s]',
        line: { color: MIRA_PLOT_COLORS.cobalt, width: 2.2 },
      },
      {
        x: ts,
        y: rows.map((r) => r.distance_m ?? params.offset_m),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: 'Distancia d(t) [m]',
        line: { color: MIRA_PLOT_COLORS.purple, width: 2, dash: 'dash' as const },
      },
    ],
    [ts, rows, params.offset_m],
  );

  const dopplerTraces = useMemo(
    () => [
      {
        x: ts,
        y: rows.map((r) => r.doppler_hz),
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: 'Doppler f_D(t) [Hz]',
        line: { color: MIRA_PLOT_COLORS.teal, width: 2.2 },
      },
      {
        x: ts,
        y: rows.map((r) => r.rx_x_m ?? params.speed_m_s * r.time_s),
        type: 'scatter' as const,
        mode: 'lines' as const,
        yaxis: 'y2',
        name: 'Coordenada x(t) = v·t [m]',
        line: { color: MIRA_PLOT_COLORS.orange, width: 1.8, dash: 'dot' as const },
      },
    ],
    [ts, rows, params.speed_m_s],
  );

  const cursorShape = {
    type: 'line' as const,
    x0: currentRow?.time_s ?? 0,
    x1: currentRow?.time_s ?? 0,
    y0: 0,
    y1: 1,
    yref: 'paper' as const,
    line: { color: '#292229', width: 1.4, dash: 'dot' as const },
  };

  return (
    <div className="mira-page-scroll">
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">Geometría y Movilidad</h1>
          <p className="mira-hero-sub">
            Trayectoria r(t) = [vt, b], distancia instantánea d(t), velocidad radial v_r(t), dirección y desplazamiento Doppler
          </p>
        </div>
      </div>

      {currentRow && (
        <div className="mira-kpi-strip tabular">
          <div className="mira-kpi">
            <span>Coordenada Tx</span>
            <strong>(0,0; 0,0) m</strong>
          </div>
          <div className="mira-kpi">
            <span>Coordenada Rx r(t)</span>
            <strong>({(currentRow.rx_x_m ?? 0).toFixed(2)}; {params.offset_m.toFixed(1)}) m</strong>
          </div>
          <div className="mira-kpi">
            <span>Distancia d(t)</span>
            <strong>{(currentRow.distance_m ?? params.offset_m).toFixed(3)} m</strong>
          </div>
          <div className="mira-kpi">
            <span>Velocidad radial v_r</span>
            <strong>{(currentRow.radial_speed_m_s ?? 0).toFixed(3)} m/s</strong>
          </div>
          <div className="mira-kpi">
            <span>Dirección</span>
            <strong>{currentRow.direction_label ?? 'Estacionario'}</strong>
          </div>
          <div className="mira-kpi">
            <span>Doppler f_D(t)</span>
            <strong>{currentRow.doppler_hz.toFixed(2)} Hz</strong>
          </div>
        </div>
      )}

      {/* Controles directos de geometría y obstáculo */}
      <div className="mira-card" style={{ padding: 12 }}>
        <div className="mira-section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sliders size={13} color="#BF4C24" /> Controles directos de cinemática, frecuencia y obstáculo
        </div>
        <div className="mira-grid-3">
          <div className="mira-subbox">
            <label style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>
              Velocidad v [m/s] ({(params.speed_m_s * 3.6).toFixed(0)} km/h)
            </label>
            <input
              type="number"
              className="mira-num-input"
              style={{ width: '100%' }}
              value={params.speed_m_s}
              min={0}
              max={250}
              step={1}
              onChange={(e) => setParam('speed_m_s', Number(e.target.value))}
            />
          </div>
          <div className="mira-subbox">
            <label style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>
              Frecuencia portadora f_c [GHz]
            </label>
            <input
              type="number"
              className="mira-num-input"
              style={{ width: '100%' }}
              value={Number((params.frequency_hz / 1e9).toFixed(2))}
              min={1}
              max={1000}
              step={1}
              onChange={(e) => setParam('frequency_hz', Number(e.target.value) * 1e9)}
            />
          </div>
          <div className="mira-subbox">
            <label style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>
              Separación lateral b [m]
            </label>
            <input
              type="number"
              className="mira-num-input"
              style={{ width: '100%' }}
              value={params.offset_m}
              min={1}
              max={1000}
              step={1}
              onChange={(e) => setParam('offset_m', Number(e.target.value))}
            />
          </div>
          <div className="mira-subbox">
            <label style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>Modo de obstáculo</label>
            <select
              className="mira-select"
              style={{ width: '100%' }}
              value={params.obstacle_mode}
              onChange={(e) => setParam('obstacle_mode', e.target.value as 'constant' | 'geometric_segment')}
            >
              <option value="constant">Pérdida constante (L_obs)</option>
              <option value="geometric_segment">Bloqueo geométrico 2D LoS/NLoS</option>
            </select>
          </div>
          <div className="mira-subbox">
            <label style={{ display: 'block', fontWeight: 700, marginBottom: 4 }}>Posición obstáculo x_obs / y_obs [m]</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="number"
                className="mira-num-input"
                style={{ width: '50%' }}
                value={params.obstacle_x_m}
                step={1}
                onChange={(e) => setParam('obstacle_x_m', Number(e.target.value))}
              />
              <input
                type="number"
                className="mira-num-input"
                style={{ width: '50%' }}
                value={params.obstacle_y_m}
                min={1}
                step={1}
                onChange={(e) => setParam('obstacle_y_m', Number(e.target.value))}
              />
            </div>
          </div>
          <div className="mira-subbox" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button type="button" className="mira-btn mira-btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => void runSimulation()}>
              Aplicar y recalcular trayectoria
            </button>
          </div>
        </div>
      </div>

      {currentRow && <Scene2DAndReticle params={params} rows={rows} currentRow={currentRow} versionId={versionId} />}

      <div className="mira-grid-2">
        <ScientificPlot
          title="1. Velocidad Radial v_r(t) y Distancia d(t)"
          subtitle="v_r = d(d)/dt = v²t / d(t) · Negativa en acercamiento y positiva en alejamiento"
          data={radialTraces}
          layout={miraPlotLayout('Tiempo t [s]', 'Velocidad radial v_r [m/s]', {
            margin: { l: 58, r: 58, t: 56, b: 46 },
            shapes: [cursorShape],
            yaxis2: {
              title: { text: 'Distancia d [m]', standoff: 8, font: { size: 11, color: MIRA_PLOT_COLORS.purple } },
              automargin: true,
              overlaying: 'y',
              side: 'right',
              showgrid: false,
            },
          })}
          exportName="MIRA_velocidad_radial_distancia"
          loading={simLoading}
          onPointClick={(xVal) => {
            const idx = rows.findIndex((r) => Math.abs(r.time_s - xVal) < params.step_s * 2);
            if (idx >= 0) setTimeIndex(idx);
          }}
        />

        <ScientificPlot
          title="2. Desplazamiento Doppler f_D(t) y Posición x(t)"
          subtitle="f_D(t) = −(f_c / c)·v_r(t) · Cero exacto en t = 0 s (máxima aproximación)"
          data={dopplerTraces}
          layout={miraPlotLayout('Tiempo t [s]', 'Doppler f_D [Hz]', {
            margin: { l: 58, r: 58, t: 56, b: 46 },
            shapes: [cursorShape],
            yaxis2: {
              title: { text: 'Posición x(t) [m]', standoff: 8, font: { size: 11, color: MIRA_PLOT_COLORS.orange } },
              automargin: true,
              overlaying: 'y',
              side: 'right',
              showgrid: false,
            },
          })}
          exportName="MIRA_doppler_trayectoria"
          loading={simLoading}
        />
      </div>
    </div>
  );
};
