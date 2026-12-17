import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, Line, OrbitControls } from '@react-three/drei';
import type { MiraParams, SimRow } from '../types/mira';

interface Scene3DProps {
  params: MiraParams;
  rows: SimRow[];
  currentRow: SimRow;
}

/** Escena geométrica 3D en escala metros (100 % local, sin fuentes CDN). */
export const Scene3D: React.FC<Scene3DProps> = ({ params, rows, currentRow }) => {
  const scale = 0.1;
  const rxX = (currentRow.rx_x_m ?? params.speed_m_s * currentRow.time_s) * scale;
  const rxZ = (currentRow.rx_y_m ?? params.offset_m) * scale;

  const pathPoints = useMemo<[number, number, number][]>(() => {
    if (!rows.length) return [[-5, 0.3, rxZ], [5, 0.3, rxZ]];
    const first = rows[0];
    const last = rows[rows.length - 1];
    return [
      [(first.rx_x_m ?? params.speed_m_s * first.time_s) * scale, 0.25, params.offset_m * scale],
      [(last.rx_x_m ?? params.speed_m_s * last.time_s) * scale, 0.25, params.offset_m * scale],
    ];
  }, [rows, params.speed_m_s, params.offset_m, rxZ]);

  const isBlocked = Boolean(currentRow.los_blocked);
  const marginOk = (currentRow.margin_db ?? 0) >= 0;
  const rayColor = isBlocked ? '#ff5e6c' : marginOk ? '#22d39a' : '#f5b841';

  return (
    <div id="mira-3d-card" className="mira-card">
      <div className="mira-plot-header">
        <div>
          <div className="mira-plot-title">Vista Geométrica 3D Interactiva · Escala 1:10 m (Rotar / Zoom)</div>
          <div className="mira-plot-sub">
            Representación espacial geométrica Tx–Rx y obstáculo · No simula campos EM 3D
          </div>
        </div>
        <span className="mira-badge tabular">
          d = {(currentRow.distance_m ?? params.offset_m).toFixed(2)} m · {isBlocked ? 'NLoS' : 'LoS'}
        </span>
      </div>
      <div style={{ width: '100%', height: 360, background: '#07131d', position: 'relative' }}>
        <Canvas
          gl={{ preserveDrawingBuffer: true, antialias: true }}
          camera={{ position: [rxX * 0.5 + 10, 12, rxZ + 14], fov: 46 }}
        >
          <color attach="background" args={['#07131d']} />
          <ambientLight intensity={0.85} />
          <directionalLight position={[12, 18, 10]} intensity={1.1} />

          <Grid
            position={[0, 0, rxZ * 0.5]}
            args={[60, 60]}
            cellSize={1}
            cellColor="#112b3e"
            sectionSize={5}
            sectionColor="#214d6d"
          />

          {/* Estación Tx fija en (0, 0) */}
          <group position={[0, 0, 0]}>
            <mesh position={[0, 1.2, 0]}>
              <cylinderGeometry args={[0.16, 0.28, 2.4, 16]} />
              <meshStandardMaterial color="#38bdf8" metalness={0.4} roughness={0.35} />
            </mesh>
            <mesh position={[0, 2.55, 0]}>
              <sphereGeometry args={[0.32, 16, 16]} />
              <meshStandardMaterial color="#2ee6d6" emissive="#2ee6d6" emissiveIntensity={0.45} />
            </mesh>
          </group>

          {/* Trayectoria móvil Rx */}
          <Line points={pathPoints} color="#38bdf8" lineWidth={2} dashed dashSize={0.4} gapSize={0.25} />

          {/* Rayo geométrico LoS */}
          <Line
            points={[
              [0, 2.5, 0],
              [rxX, 0.55, rxZ],
            ]}
            color={rayColor}
            lineWidth={2.8}
            dashed={isBlocked}
          />

          {/* Obstáculo geométrico 3D si aplica */}
          {params.obstacle_mode === 'geometric_segment' && (
            <group position={[params.obstacle_x_m * scale, 1.6, params.obstacle_y_m * scale]}>
              <mesh>
                <boxGeometry
                  args={[
                    Math.max(0.4, params.obstacle_half_width_m * 2 * scale),
                    3.2,
                    Math.max(0.4, params.obstacle_half_depth_m * 2 * scale),
                  ]}
                />
                <meshStandardMaterial
                  color={isBlocked ? '#ff5e6c' : '#f5b841'}
                  transparent
                  opacity={0.55}
                />
              </mesh>
            </group>
          )}

          {/* Receptor móvil Rx */}
          <group position={[rxX, 0, rxZ]}>
            <mesh position={[0, 0.35, 0]}>
              <boxGeometry args={[0.9, 0.5, 0.55]} />
              <meshStandardMaterial color="#f5b841" metalness={0.3} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.78, 0]}>
              <sphereGeometry args={[0.2, 16, 16]} />
              <meshStandardMaterial color="#2ee6d6" />
            </mesh>
          </group>

          <OrbitControls target={[rxX * 0.4, 0.8, rxZ * 0.5]} enableDamping dampingFactor={0.08} />
        </Canvas>
        <div
          style={{
            position: 'absolute',
            left: 12,
            bottom: 10,
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            background: 'rgba(7, 19, 29, 0.84)',
            border: '1px solid #214d6d',
            borderRadius: 6,
            padding: '5px 10px',
            fontSize: 11,
            color: '#e6f3f7',
            pointerEvents: 'none',
          }}
        >
          <span><strong style={{ color: '#2ee6d6' }}>● Tx (0, 0)</strong></span>
          <span><strong style={{ color: '#f5b841' }}>■ Rx ({(rxX / scale).toFixed(1)} m, {(rxZ / scale).toFixed(1)} m)</strong></span>
          <span><strong style={{ color: rayColor }}>— Rayo LoS geométrico</strong></span>
          {params.obstacle_mode === 'geometric_segment' && (
            <span><strong style={{ color: isBlocked ? '#ff5e6c' : '#f5b841' }}>▭ Obstáculo 3D</strong></span>
          )}
        </div>
      </div>
    </div>
  );
};
