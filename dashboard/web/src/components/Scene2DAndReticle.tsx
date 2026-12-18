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
  const h = 300;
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
      ? staticOk ? '#C45B2C' : '#A82436'
      : isBlocked ? '#A82436' : marginOk ? '#C45B2C' : '#C97A16';

  const hasGeomObs = params.obstacle_mode === 'geometric_segment';
  const obsX1 = sx(params.obstacle_x_m - params.obstacle_half_width_m);
  const obsX2 = sx(params.obstacle_x_m + params.obstacle_half_width_m);
  const obsY1 = sy(params.obstacle_y_m + params.obstacle_half_depth_m);
  const obsY2 = sy(params.obstacle_y_m - params.obstacle_half_depth_m);

  const scaleMeters = spanX > 80 ? 20 : 10;
  const scalePx = (scaleMeters / (maxX - minX)) * pw;

  const phiWrap = currentRow.phase_wrapped_rad;
  const rC = 72;
  const cxR = 115;
  const cyR = 115;
  const rxAngle = -Math.PI / 2 + phiWrap;
  const dotX = cxR + rC * Math.cos(rxAngle);
  const dotY = cyR + rC * Math.sin(rxAngle);

  const lockedStatic = currentRow.inside_static_threshold;
  const lowSlope = Math.abs(currentRow.phase_slope_rad_s) <= 1.0;

  return (
    <div className="mira-scene-grid">
      <div className="mira-card">
        <div className="mira-plot-header">
          <div>
            <div className="mira-plot-title">Plano Geométrico 2D · Tx fijo (0, 0) → Rx móvil r(t) = [vt, b]</div>
            <div className="mira-plot-sub">
              Escala exacta en metros · Sin trazado de campos EM no calculados
            </div>
          </div>
          <span className="mira-badge tabular">
            d = {(currentRow.distance_m ?? params.offset_m).toFixed(2)} m
          </span>
        </div>
        <div style={{ background: '#FFFCF8', padding: 8 }}>
          <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block', maxHeight: 320 }}>
            <defs>
              <marker id="miraArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#6D3B82" />
              </marker>
            </defs>
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const gx = ml + f * pw;
              const gy = mt + f * ph;
              const wx = minX + f * (maxX - minX);
              const wy = maxY - f * (maxY - minY);
              return (
                <g key={f}>
                  <line x1={gx} y1={mt} x2={gx} y2={mt + ph} stroke="#EADFD4" strokeWidth="1" />
                  <line x1={ml} y1={gy} x2={ml + pw} y2={gy} stroke="#EADFD4" strokeWidth="1" />
                  <text x={gx} y={mt + ph + 16} textAnchor="middle" fill="#6E565E" fontSize="10" fontFamily="monospace">
                    {wx.toFixed(0)} m
                  </text>
                  <text x={ml - 6} y={gy + 3} textAnchor="end" fill="#6E565E" fontSize="10" fontFamily="monospace">
                    {wy.toFixed(0)}
                  </text>
                </g>
              );
            })}
            <rect x={ml} y={mt} width={pw} height={ph} fill="none" stroke="#B79E90" strokeWidth="1.2" />

            <line x1={ml + pw - 20 - scalePx} y1={mt + 14} x2={ml + pw - 20} y2={mt + 14} stroke="#4A182B" strokeWidth="2.5" />
            <line x1={ml + pw - 20 - scalePx} y1={mt + 10} x2={ml + pw - 20 - scalePx} y2={mt + 18} stroke="#4A182B" strokeWidth="1.8" />
            <line x1={ml + pw - 20} y1={mt + 10} x2={ml + pw - 20} y2={mt + 18} stroke="#4A182B" strokeWidth="1.8" />
            <text x={ml + pw - 20 - scalePx / 2} y={mt + 10} textAnchor="middle" fill="#4A182B" fontSize="10" fontFamily="monospace">
              {scaleMeters} m
            </text>

            <line x1={pathX1} y1={pathY} x2={pathX2} y2={pathY} stroke="#6D3B82" strokeWidth="2" strokeDasharray="5 4" />
            <line x1={txX} y1={txY} x2={txX} y2={pathY} stroke="#B89F92" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x={txX + 6} y={(txY + pathY) / 2} fill="#6E565E" fontSize="10" fontFamily="monospace">
              b = {params.offset_m.toFixed(1)} m
            </text>

            {hasGeomObs && (
              <g>
                <rect
                  x={Math.min(obsX1, obsX2)}
                  y={Math.min(obsY1, obsY2)}
                  width={Math.max(8, Math.abs(obsX2 - obsX1))}
                  height={Math.max(8, Math.abs(obsY2 - obsY1))}
                  fill={isBlocked ? 'rgba(168, 36, 54, 0.25)' : 'rgba(196, 91, 44, 0.16)'}
                  stroke={isBlocked ? '#A82436' : '#C45B2C'}
                  strokeWidth="1.8"
                />
                <text
                  x={(obsX1 + obsX2) / 2}
                  y={Math.min(obsY1, obsY2) - 5}
                  textAnchor="middle"
                  fill={isBlocked ? '#A82436' : '#8D3D1E'}
                  fontSize="10"
                  fontFamily="monospace"
                >
                  Obstáculo ({params.obstacle_db} dB)
                </text>
              </g>
            )}

            <line
              x1={txX}
              y1={txY}
              x2={rxX}
              y2={rxY}
              stroke={rayColor}
              strokeWidth="2.8"
              strokeDasharray={isBlocked ? '6 4' : undefined}
            />

            <circle cx={txX} cy={txY} r="10" fill="rgba(74, 24, 43, 0.14)" stroke="#4A182B" strokeWidth="1.6" />
            <circle cx={txX} cy={txY} r="4.5" fill="#C45B2C" />
            <text x={txX + 12} y={txY + 4} fill="#23151B" fontSize="11" fontWeight="700">
              Tx (0, 0)
            </text>

            {params.speed_m_s > 0 && (
              <line x1={rxX} y1={rxY} x2={rxX + 26} y2={rxY} stroke="#6D3B82" strokeWidth="1.8" markerEnd="url(#miraArrow)" />
            )}
            <circle cx={rxX} cy={rxY} r="9" fill="rgba(109, 59, 130, 0.16)" stroke="#6D3B82" strokeWidth="1.6" />
            <circle cx={rxX} cy={rxY} r="4.2" fill="#6D3B82" />
            <text x={rxX} y={rxY - 13} textAnchor="middle" fill="#23151B" fontSize="10.5" fontWeight="700">
              Rx ({rxWorldX.toFixed(1)}, {rxWorldY.toFixed(0)}) m · v={params.speed_m_s.toFixed(1)} m/s
            </text>

            <text x={ml + pw / 2} y={h - 6} textAnchor="middle" fill="#5E464F" fontSize="10.5">
              Posición longitudinal x(t) = v·t [m] · Estado: {isBlocked ? 'BLOQUEO NLoS' : 'Línea de vista LoS'}
            </text>
          </svg>
        </div>
      </div>

      {/* Panel derecho: Retícula polar de fase Adler */}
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
          <svg viewBox="0 0 230 230" style={{ width: '100%', maxWidth: 230, margin: '0 auto', display: 'block' }}>
            <circle cx={cxR} cy={cyR} r={rC} fill="#250A15" stroke="#783A52" strokeWidth="2" />
            <circle cx={cxR} cy={cyR} r={rC * 0.62} fill="none" stroke="#542236" strokeWidth="1" strokeDasharray="3 3" />
            <line x1={cxR - rC - 10} y1={cyR} x2={cxR + rC + 10} y2={cyR} stroke="#632940" strokeWidth="1" />
            <line x1={cxR} y1={cyR - rC - 10} x2={cxR} y2={cyR + rC + 10} stroke="#632940" strokeWidth="1" />

            <circle cx={cxR} cy={cyR - rC} r="5" fill="#F2A673" />
            <text x={cxR} y={cyR - rC - 11} textAnchor="middle" fill="#FFE0C9" fontSize="10" fontWeight="700">
              Ref 0 rad
            </text>
            <text x={cxR + rC + 10} y={cyR + 4} fill="#DFC0B4" fontSize="9.5">+π/2</text>
            <text x={cxR - rC - 28} y={cyR + 4} fill="#DFC0B4" fontSize="9.5">-π/2</text>

            <line x1={cxR} y1={cyR} x2={dotX} y2={dotY} stroke="#E28858" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx={dotX} cy={dotY} r="7" fill={lockedStatic ? '#F2A673' : '#DF5366'} stroke="#250A15" strokeWidth="2" />
            <circle cx={cxR} cy={cyR} r="3.5" fill="#FFF7F0" />

            <text x={cxR} y={cyR + 28} textAnchor="middle" fill="#FFF7F0" fontSize="12" fontFamily="monospace" fontWeight="700">
              {phiWrap.toFixed(3)} rad
            </text>
            <text x={cxR} y={cyR + 43} textAnchor="middle" fill="#E9C6B7" fontSize="9.5" fontFamily="monospace">
              dφ/dt = {currentRow.phase_slope_rad_s.toFixed(2)} rad/s
            </text>
          </svg>

          <div className="mira-reticle-stats tabular">
            <div>
              <span>φ continua</span>
              <strong>{currentRow.phase_rad.toFixed(2)} rad</strong>
            </div>
            <div>
              <span>2πΔf / K</span>
              <strong>
                {params.gain_rad_s > 0
                  ? ((2 * Math.PI * currentRow.residual_doppler_hz) / params.gain_rad_s).toFixed(3)
                  : '∞'}
              </strong>
            </div>
            <div>
              <span>Equilibrio φ_s</span>
              <strong>{currentRow.equilibrium_rad != null ? `${currentRow.equilibrium_rad.toFixed(3)}` : 'No existe'}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
