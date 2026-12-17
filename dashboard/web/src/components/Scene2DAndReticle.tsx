import React from 'react';
import type { MiraParams, SimRow } from '../types/mira';

interface Scene2DProps {
  params: MiraParams;
  rows: SimRow[];
  currentRow: SimRow;
  versionId: 'v0' | 'v1';
}

/** Escena geométrica 2D físicamente honesta + Retícula de fase sincronizada ("Cocuyo"). */
export const Scene2DAndReticle: React.FC<Scene2DProps> = ({ params, rows, currentRow, versionId }) => {
  const xs = rows.map((r) => r.rx_x_m ?? params.speed_m_s * r.time_s);
  const rawMinX = Math.min(0, ...xs, params.obstacle_mode === 'geometric_segment' ? params.obstacle_x_m - 10 : 0);
  const rawMaxX = Math.max(0, ...xs, params.obstacle_mode === 'geometric_segment' ? params.obstacle_x_m + 10 : 0);
  const spanX = Math.max(20, rawMaxX - rawMinX);
  const padX = Math.max(8, spanX * 0.16);
  const minX = rawMinX - padX;
  const maxX = rawMaxX + padX;
  const maxY = Math.max(params.offset_m * 1.24, 30);
  const minY = -maxY * 0.15;

  const w = 660;
  const h = 320;
  const ml = 54;
  const mr = 24;
  const mt = 28;
  const mb = 38;
  const pw = w - ml - mr;
  const ph = h - mt - mb;

  const sx = (x: number) => ml + ((x - minX) / (maxX - minX)) * pw;
  const sy = (y: number) => mt + ph - ((y - minY) / (maxY - minY)) * ph;

  const txX = sx(0);
  const txY = sy(0);
  const rxWorldX = currentRow.rx_x_m ?? params.speed_m_s * currentRow.time_s;
  const rxWorldY = currentRow.rx_y_m ?? params.offset_m;
  const rxX = sx(rxWorldX);
  const rxY = sy(rxWorldY);

  const pathX1 = sx(xs[0] ?? -10);
  const pathX2 = sx(xs[xs.length - 1] ?? 10);
  const pathY = sy(params.offset_m);

  const isBlocked = Boolean(currentRow.los_blocked);
  const marginOk = (currentRow.margin_db ?? 0) >= 0;
  const staticOk = currentRow.inside_static_threshold;

  const rayColor =
    versionId === 'v0'
      ? staticOk ? '#2ee6d6' : '#ff5e6c'
      : isBlocked ? '#ff5e6c' : marginOk ? '#22d39a' : '#f5b841';

  // Posición de obstáculo geométrico si está activo
  const hasGeomObs = params.obstacle_mode === 'geometric_segment';
  const obsX1 = sx(params.obstacle_x_m - params.obstacle_half_width_m);
  const obsX2 = sx(params.obstacle_x_m + params.obstacle_half_width_m);
  const obsY1 = sy(params.obstacle_y_m + params.obstacle_half_depth_m);
  const obsY2 = sy(params.obstacle_y_m - params.obstacle_half_depth_m);

  // Barra de escala en metros
  const scaleMeters = spanX > 80 ? 20 : 10;
  const scalePx = (scaleMeters / (maxX - minX)) * pw;

  // Retícula de fase Adler ("Cocuyo"): φ_ref = 0 (arriba) vs φ_wrapped(t)
  const phiWrap = currentRow.phase_wrapped_rad;
  const rC = 74;
  const cxR = 115;
  const cyR = 115;
  const rxAngle = -Math.PI / 2 + phiWrap;
  const dotX = cxR + rC * Math.cos(rxAngle);
  const dotY = cyR + rC * Math.sin(rxAngle);

  const lockedStatic = currentRow.inside_static_threshold;
  const lowSlope = Math.abs(currentRow.phase_slope_rad_s) <= 1.0;

  return (
    <div className="mira-scene-grid">
      {/* Panel izquierdo: Geometría 2D Tx-Rx con escala en metros */}
      <div className="mira-card">
        <div className="mira-plot-header">
          <div>
            <div className="mira-plot-title">Escena Geométrica 2D · Tx fijo (0, 0) → Rx móvil r(t) = [vt, b]</div>
            <div className="mira-plot-sub">
              Representación geométrica espacial (m) · No dibuja campos electromagnéticos no calculados
            </div>
          </div>
          <span className="mira-badge tabular">
            d = {(currentRow.distance_m ?? params.offset_m).toFixed(2)} m
          </span>
        </div>
        <div style={{ background: '#071521', padding: 8 }}>
          <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block', maxHeight: 330 }}>
            <defs>
              <marker id="miraArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38bdf8" />
              </marker>
            </defs>
            {/* Cuadrícula de coordenadas */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const gx = ml + f * pw;
              const gy = mt + f * ph;
              const wx = minX + f * (maxX - minX);
              const wy = maxY - f * (maxY - minY);
              return (
                <g key={f}>
                  <line x1={gx} y1={mt} x2={gx} y2={mt + ph} stroke="#132d42" strokeWidth="1" />
                  <line x1={ml} y1={gy} x2={ml + pw} y2={gy} stroke="#132d42" strokeWidth="1" />
                  <text x={gx} y={mt + ph + 16} textAnchor="middle" fill="#8bb0c9" fontSize="10" fontFamily="monospace">
                    {wx.toFixed(0)} m
                  </text>
                  <text x={ml - 6} y={gy + 3} textAnchor="end" fill="#8bb0c9" fontSize="10" fontFamily="monospace">
                    {wy.toFixed(0)}
                  </text>
                </g>
              );
            })}
            <rect x={ml} y={mt} width={pw} height={ph} fill="none" stroke="#28506e" strokeWidth="1.2" />

            {/* Despeje lateral b */}
            <line x1={txX} y1={txY} x2={txX} y2={pathY} stroke="#416b8a" strokeDasharray="4 4" strokeWidth="1.2" />
            <text x={txX + 6} y={(txY + pathY) / 2} fill="#9ebbd0" fontSize="10.5" fontFamily="monospace">
              b = {params.offset_m.toFixed(1)} m
            </text>

            {/* Trayectoria rectilínea Rx */}
            <line x1={pathX1} y1={pathY} x2={pathX2} y2={pathY} stroke="#2c5878" strokeWidth="3" strokeLinecap="round" />
            <line x1={pathX1} y1={pathY} x2={pathX2} y2={pathY} stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="6 5" />

            {/* Obstáculo geométrico 2D (cuando está activo) */}
            {hasGeomObs && (
              <g>
                <rect
                  x={Math.min(obsX1, obsX2)}
                  y={Math.min(obsY1, obsY2)}
                  width={Math.max(4, Math.abs(obsX2 - obsX1))}
                  height={Math.max(4, Math.abs(obsY2 - obsY1))}
                  rx="2"
                  fill={isBlocked ? 'rgba(255, 94, 108, 0.35)' : 'rgba(245, 184, 65, 0.25)'}
                  stroke={isBlocked ? '#ff5e6c' : '#f5b841'}
                  strokeWidth="1.8"
                />
                <text
                  x={(obsX1 + obsX2) / 2}
                  y={Math.min(obsY1, obsY2) - 5}
                  textAnchor="middle"
                  fill={isBlocked ? '#ff8e98' : '#f5b841'}
                  fontSize="10"
                >
                  Obstáculo ({params.obstacle_db.toFixed(0)} dB)
                </text>
              </g>
            )}

            {/* Rayo geométrico LoS Tx -> Rx */}
            <line
              x1={txX}
              y1={txY}
              x2={rxX}
              y2={rxY}
              stroke={rayColor}
              strokeWidth="2.4"
              strokeDasharray={isBlocked ? '6 4' : undefined}
            />

            {/* Vector velocidad v */}
            {params.speed_m_s > 0 && (
              <line
                x1={rxX}
                y1={rxY - 14}
                x2={rxX + 34}
                y2={rxY - 14}
                stroke="#38bdf8"
                strokeWidth="2"
                markerEnd="url(#miraArrow)"
              />
            )}

            {/* Tx fijo */}
            <circle cx={txX} cy={txY} r="10" fill="rgba(46, 230, 214, 0.18)" stroke="#2ee6d6" strokeWidth="1.5" />
            <circle cx={txX} cy={txY} r="4.5" fill="#2ee6d6" />
            <text x={txX + 12} y={txY + 4} fill="#e6f3f7" fontSize="11.5" fontWeight="700">
              Tx (0, 0)
            </text>

            {/* Rx móvil animado */}
            <circle cx={rxX} cy={rxY} r="12" fill="rgba(245, 184, 65, 0.22)" />
            <circle cx={rxX} cy={rxY} r="6" fill="#f5b841" stroke="#07131d" strokeWidth="1.5" />
            <text x={rxX} y={rxY - 22} textAnchor="middle" fill="#fef3c7" fontSize="11" fontWeight="700" fontFamily="monospace">
              Rx ({rxWorldX.toFixed(1)}, {rxWorldY.toFixed(0)}) m · v={params.speed_m_s} m/s
            </text>

            {/* Barra de escala */}
            <g transform={`translate(${ml + pw - scalePx - 14}, ${mt + 14})`}>
              <line x1={0} y1={8} x2={scalePx} y2={8} stroke="#e6f3f7" strokeWidth="2" />
              <line x1={0} y1={4} x2={0} y2={12} stroke="#e6f3f7" strokeWidth="2" />
              <line x1={scalePx} y1={4} x2={scalePx} y2={12} stroke="#e6f3f7" strokeWidth="2" />
              <text x={scalePx / 2} y={4} textAnchor="middle" fill="#e6f3f7" fontSize="9.5" fontFamily="monospace">
                {scaleMeters} m
              </text>
            </g>

            {/* Leyenda explícita */}
            <text x={ml} y={h - 8} fill="#9ebbd0" fontSize="10">
              Línea recta = trayecto geométrico Tx–Rx ({isBlocked ? 'NLoS obstruido' : 'LoS libre'}) · Eje Y [m]
            </text>
          </svg>
        </div>
      </div>

      {/* Panel derecho: Retícula de fase Adler ("Cocuyo") */}
      <div className="mira-card">
        <div className="mira-plot-header">
          <div>
            <div className="mira-plot-title">Sincronizador Adler · Fase envuelta φ(t)</div>
            <div className="mira-plot-sub">Referencia 0 rad vs fase del lazo</div>
          </div>
          <span className={`mira-pill ${lockedStatic && lowSlope ? 'ok' : lockedStatic ? 'warn' : 'bad'}`}>
            {lockedStatic && lowSlope ? 'Enganchado' : lockedStatic ? 'Transitorio' : 'Fuera umbral'}
          </span>
        </div>
        <div className="mira-reticle-body">
          <svg viewBox="0 0 230 230" style={{ width: 205, height: 205, display: 'block', margin: '0 auto' }}>
            {/* Círculo de fase [-π, π] */}
            <circle cx={cxR} cy={cyR} r={rC} fill="#081a28" stroke="#24455e" strokeWidth="2" />
            <circle cx={cxR} cy={cyR} r={rC - 16} fill="none" stroke="#143248" strokeDasharray="3 4" />
            {/* Arco de equilibrio estático [-π/2, +π/2] */}
            <path
              d={`M ${cxR - rC} ${cyR} A ${rC} ${rC} 0 0 1 ${cxR + rC} ${cyR}`}
              fill="none"
              stroke="rgba(46, 230, 214, 0.35)"
              strokeWidth="4"
            />
            {/* Referencia 0 rad (arriba) */}
            <line x1={cxR} y1={cyR - rC - 8} x2={cxR} y2={cyR - rC + 8} stroke="#2ee6d6" strokeWidth="2.5" />
            <text x={cxR} y={cyR - rC - 12} textAnchor="middle" fill="#2ee6d6" fontSize="10" fontFamily="monospace">
              Ref 0 rad
            </text>
            <text x={cxR + rC + 10} y={cyR + 4} fill="#8bb0c9" fontSize="9.5" fontFamily="monospace">+π/2</text>
            <text x={cxR - rC - 26} y={cyR + 4} fill="#8bb0c9" fontSize="9.5" fontFamily="monospace">-π/2</text>

            {/* Vector de fase instantánea */}
            <line
              x1={cxR}
              y1={cyR}
              x2={dotX}
              y2={dotY}
              stroke={lockedStatic ? '#f5b841' : '#ff5e6c'}
              strokeWidth="2.5"
            />
            <circle
              cx={dotX}
              cy={dotY}
              r={lowSlope && lockedStatic ? 9 : 7}
              fill={lockedStatic ? '#f5b841' : '#ff5e6c'}
              fillOpacity="0.28"
            />
            <circle cx={dotX} cy={dotY} r="5.5" fill={lockedStatic ? '#f5b841' : '#ff5e6c'} stroke="#07131d" strokeWidth="1.5" />
            <circle cx={cxR} cy={cyR} r="4" fill="#9ebbd0" />

            {/* Lectura central */}
            <text x={cxR} y={cyR + 28} textAnchor="middle" fill="#e6f3f7" fontSize="12" fontWeight="700" fontFamily="monospace">
              {phiWrap.toFixed(3)} rad
            </text>
            <text x={cxR} y={cyR + 44} textAnchor="middle" fill="#9ebbd0" fontSize="10" fontFamily="monospace">
              dφ/dt = {currentRow.phase_slope_rad_s.toFixed(2)} rad/s
            </text>
          </svg>
          <div className="mira-reticle-stats tabular">
            <div><span>φ continua</span><strong>{currentRow.phase_rad.toFixed(3)} rad</strong></div>
            <div><span>Δf residual</span><strong>{currentRow.residual_doppler_hz.toFixed(2)} Hz</strong></div>
            <div><span>Umbral K</span><strong>{params.gain_rad_s.toFixed(1)} rad/s</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
};
