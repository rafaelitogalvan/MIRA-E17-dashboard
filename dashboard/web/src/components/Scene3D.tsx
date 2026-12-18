import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Camera, CloudRain, Plane, RadioTower, TrainFront } from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';
import { Scene2DAndReticle } from './Scene2DAndReticle';
import type { MiraParams, SimRow, VehicleType } from '../types/mira';

type CameraPreset = 'persp' | 'top' | 'side';

function detectWebGLSupport(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch {
    return false;
  }
}

class WebGLErrorBoundary extends Component<{ fallback: React.ReactNode; children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const CameraRig: React.FC<{
  preset: CameraPreset;
  rxX: number;
  rxAltY: number;
  rxZ: number;
  controlsRef: React.MutableRefObject<any>;
}> = ({ preset, rxX, rxAltY, rxZ, controlsRef }) => {
  const { camera } = useThree();
  useEffect(() => {
    const midX = rxX * 0.45;
    const midZ = rxZ * 0.48;
    if (preset === 'top') {
      camera.position.set(midX, 24, midZ + 0.01);
    } else if (preset === 'side') {
      camera.position.set(-16.5, 4.2, midZ);
    } else {
      camera.position.set(midX - 10.5, 7.6, rxZ * 0.52 + 13.2);
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(midX, preset === 'top' ? 0 : rxAltY * 0.55, midZ);
      controlsRef.current.update();
    } else {
      camera.lookAt(midX, preset === 'top' ? 0 : rxAltY * 0.55, midZ);
    }
  }, [preset, camera, controlsRef, rxX, rxAltY, rxZ]);
  return null;
};

interface Scene3DProps {
  params: MiraParams;
  rows: SimRow[];
  currentRow: SimRow;
  versionId: 'v0' | 'v1';
}

/** Terreno serrano cálido de referencia visual (sin cálculo EM 3D). */
const TerrainMesh: React.FC<{ centerZ: number }> = ({ centerZ }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(76, 76, 54, 54);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color('#C59772');
    const cMid = new THREE.Color('#9F6B4B');
    const cHigh = new THREE.Color('#6E4335');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const distTx = Math.hypot(x, z + centerZ * 0.45);
      // Valle suave en la ruta Tx-Rx y cordillera escénica al fondo/flancos
      const ridge1 = Math.sin(x * 0.14 + 0.6) * Math.cos(z * 0.12 - 0.3) * 1.4;
      const ridge2 = Math.sin(x * 0.28 - z * 0.22) * 0.55;
      const backdropHill = Math.max(0, (distTx - 12) * 0.16);
      const y = Math.max(-0.35, (ridge1 + ridge2) * Math.min(1, distTx / 10) + backdropHill * 0.45 - 0.2);
      pos.setY(i, y);

      const hNorm = Math.min(1, Math.max(0, (y + 0.2) / 5.5));
      if (hNorm < 0.5) {
        tmp.copy(cLow).lerp(cMid, hNorm * 2);
      } else {
        tmp.copy(cMid).lerp(cHigh, (hNorm - 0.5) * 2);
      }
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [centerZ]);

  return (
    <mesh geometry={geo} position={[0, -0.05, centerZ * 0.45]} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.92} metalness={0.04} />
    </mesh>
  );
};

/** Lluvia 3D animada proporcional a params.rain_db_km. */
const RainField: React.FC<{ intensityDbKm: number; centerZ: number }> = ({ intensityDbKm, centerZ }) => {
  const linesRef = useRef<THREE.LineSegments>(null);
  const count = intensityDbKm <= 0 ? 0 : Math.min(720, Math.max(240, Math.round(intensityDbKm * 18)));

  const positions = useMemo(() => {
    const arr = new Float32Array(Math.max(1, count) * 6);
    for (let i = 0; i < count; i++) {
      const rx = ((i * 73) % 36) - 18;
      const ry = ((i * 41) % 16) + 0.5;
      const rz = (((i * 97) % 36) - 18) + centerZ * 0.5;
      arr[i * 6] = rx;
      arr[i * 6 + 1] = ry;
      arr[i * 6 + 2] = rz;
      arr[i * 6 + 3] = rx - 0.22;
      arr[i * 6 + 4] = ry - 0.85;
      arr[i * 6 + 5] = rz + 0.08;
    }
    return arr;
  }, [count, centerZ]);

  useFrame((_, delta) => {
    if (!linesRef.current || count === 0) return;
    const attr = linesRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const speedY = 14 + Math.min(18, intensityDbKm * 0.35);
    const windX = -3.4;
    for (let i = 0; i < count; i++) {
      let y0 = arr[i * 6 + 1] - speedY * delta;
      let x0 = arr[i * 6] + windX * delta;
      if (y0 < 0.2) {
        y0 = 16.5;
        x0 = ((i * 73 + Math.round(arr[i * 6 + 2] * 7)) % 36) - 18;
      }
      arr[i * 6] = x0;
      arr[i * 6 + 1] = y0;
      arr[i * 6 + 3] = x0 - 0.22;
      arr[i * 6 + 4] = y0 - 0.85;
    }
    attr.needsUpdate = true;
  });

  if (count === 0) return null;

  return (
    <lineSegments ref={linesRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#F5EFE8" transparent opacity={0.72} />
    </lineSegments>
  );
};

/** Torre de transmisión reticular realista con plato parabólico apuntando al móvil Rx. */
const TxAntennaTower: React.FC<{ target: [number, number, number] }> = ({ target }) => {
  const dishGroupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (dishGroupRef.current) {
      dishGroupRef.current.lookAt(target[0], target[1], target[2]);
    }
    if (pulseRef.current) {
      const t = (clock.getElapsedTime() * 1.4) % 1;
      const sc = 0.35 + t * 1.1;
      pulseRef.current.scale.set(sc, sc, 1);
      pulseRef.current.position.z = 0.25 + t * 0.95;
      const mat = pulseRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * 0.7;
    }
    if (beaconRef.current) {
      const blink = Math.sin(clock.getElapsedTime() * 4.2) > 0 ? 1.4 : 0.25;
      (beaconRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = blink;
    }
  });

  const legs: [number, number][] = [
    [-0.42, -0.42],
    [0.42, -0.42],
    [0.42, 0.42],
    [-0.42, 0.42],
  ];

  return (
    <group position={[0, 0, 0]}>
      {/* Base de concreto */}
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[1.4, 0.28, 1.4]} />
        <meshStandardMaterial color="#6F625B" roughness={0.9} />
      </mesh>

      {/* 4 patas principales en celosía inclinada */}
      {legs.map(([lx, lz], idx) => (
        <mesh
          key={idx}
          position={[lx * 0.68, 2.0, lz * 0.68]}
          rotation={[lz > 0 ? 0.08 : -0.08, 0, lx > 0 ? -0.08 : 0.08]}
        >
          <cylinderGeometry args={[0.045, 0.08, 3.85, 8]} />
          <meshStandardMaterial color="#4D4245" metalness={0.6} roughness={0.42} />
        </mesh>
      ))}

      {/* Travesaños horizontales y diagonales */}
      {[0.9, 1.8, 2.7, 3.55].map((hTier, idx) => {
        const w = 0.72 - idx * 0.11;
        return (
          <group key={hTier} position={[0, hTier, 0]}>
            <mesh position={[0, 0, w * 0.5]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, w, 6]} />
              <meshStandardMaterial color="#756568" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, -w * 0.5]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, w, 6]} />
              <meshStandardMaterial color="#756568" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[w * 0.5, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.025, w, 6]} />
              <meshStandardMaterial color="#756568" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[-w * 0.5, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.025, w, 6]} />
              <meshStandardMaterial color="#756568" metalness={0.5} roughness={0.5} />
            </mesh>
          </group>
        );
      })}

      {/* Plataforma superior */}
      <mesh position={[0, 3.85, 0]}>
        <cylinderGeometry args={[0.52, 0.45, 0.12, 12]} />
        <meshStandardMaterial color="#3B2A30" metalness={0.55} roughness={0.4} />
      </mesh>

      {/* Mástil superior + baliza aeronáutica roja */}
      <mesh position={[0, 4.35, 0]}>
        <cylinderGeometry args={[0.03, 0.055, 1.0, 10]} />
        <meshStandardMaterial color="#8A7B7E" metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh ref={beaconRef} position={[0, 4.88, 0]}>
        <sphereGeometry args={[0.11, 14, 14]} />
        <meshStandardMaterial color="#D93829" emissive="#FF4E2A" emissiveIntensity={1.2} />
      </mesh>

      {/* Plato parabólico sub-THz orientado al móvil */}
      <group ref={dishGroupRef} position={[0, 3.45, 0]}>
        {/* Casquete parabólico metálico */}
        <mesh position={[0, 0, -0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.52, 0.18, 0.24, 24, 1, false]} />
          <meshStandardMaterial color="#F2EAE2" metalness={0.4} roughness={0.32} />
        </mesh>
        {/* Interior iluminado del reflector */}
        <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.48, 0.12, 0.05, 24]} />
          <meshStandardMaterial color="#C88B68" metalness={0.75} roughness={0.22} />
        </mesh>
        {/* Bocina alimentadora central */}
        <mesh position={[0, 0, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.06, 0.42, 10]} />
          <meshStandardMaterial color="#4A182B" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.50]}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial color="#FF8E47" emissive="#F26B29" emissiveIntensity={0.95} />
        </mesh>
        {/* Anillo de pulso direccional */}
        <mesh ref={pulseRef} position={[0, 0, 0.55]}>
          <torusGeometry args={[0.32, 0.018, 8, 24]} />
          <meshBasicMaterial color="#F28A4B" transparent opacity={0.55} />
        </mesh>
      </group>
    </group>
  );
};

/** Receptor móvil: Avión 3D estilizado con librea borgoña/marfil y domo sub-THz. */
const Aircraft3DModel: React.FC<{ yawRad: number }> = ({ yawRad }) => {
  const craftRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!craftRef.current) return;
    // Leve oscilación aerodinámica en vuelo
    craftRef.current.position.y = Math.sin(clock.getElapsedTime() * 2.2) * 0.06;
    craftRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 1.6) * 0.035;
  });

  return (
    <group rotation={[0, yawRad, 0]}>
      <group ref={craftRef}>
        {/* Fuselaje principal */}
        <mesh rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.22, 2.35, 18]} />
          <meshStandardMaterial color="#FAF3EC" metalness={0.35} roughness={0.3} />
        </mesh>
        {/* Franja corporativa borgoña */}
        <mesh position={[0.05, 0.03, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.244, 0.225, 1.9, 18]} />
          <meshStandardMaterial color="#581C33" metalness={0.25} roughness={0.45} />
        </mesh>
        {/* Cono de proa */}
        <mesh position={[1.45, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.24, 0.65, 18]} />
          <meshStandardMaterial color="#C45B2C" metalness={0.4} roughness={0.32} />
        </mesh>
        {/* Cono de cola */}
        <mesh position={[-1.4, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.22, 0.6, 16]} />
          <meshStandardMaterial color="#FAF3EC" metalness={0.35} roughness={0.3} />
        </mesh>
        {/* Cabina */}
        <mesh position={[0.92, 0.19, 0]} scale={[1.5, 0.72, 0.88]}>
          <sphereGeometry args={[0.17, 14, 14]} />
          <meshStandardMaterial color="#2A121C" metalness={0.85} roughness={0.12} />
        </mesh>
        {/* Alas principales en flecha */}
        <mesh position={[-0.08, -0.04, 0.92]} rotation={[0, -0.28, 0]}>
          <boxGeometry args={[0.62, 0.045, 1.95]} />
          <meshStandardMaterial color="#EFE5DB" metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[-0.08, -0.04, -0.92]} rotation={[0, 0.28, 0]}>
          <boxGeometry args={[0.62, 0.045, 1.95]} />
          <meshStandardMaterial color="#EFE5DB" metalness={0.4} roughness={0.35} />
        </mesh>
        {/* Turbinas bajo las alas */}
        {[0.65, -0.65].map((zOff) => (
          <group key={zOff} position={[0.05, -0.17, zOff]}>
            <mesh rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[0.10, 0.09, 0.54, 14]} />
              <meshStandardMaterial color="#4A3A40" metalness={0.65} roughness={0.28} />
            </mesh>
            <mesh position={[-0.28, 0, 0]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#F28A4B" emissive="#D95319" emissiveIntensity={1.0} />
            </mesh>
          </group>
        ))}
        {/* Estabilizador vertical (deriva) */}
        <mesh position={[-1.18, 0.42, 0]} rotation={[0, 0, 0.25]}>
          <boxGeometry args={[0.48, 0.65, 0.05]} />
          <meshStandardMaterial color="#581C33" metalness={0.3} roughness={0.42} />
        </mesh>
        {/* Estabilizadores horizontales */}
        <mesh position={[-1.22, 0.08, 0]}>
          <boxGeometry args={[0.32, 0.035, 0.98]} />
          <meshStandardMaterial color="#EFE5DB" metalness={0.35} roughness={0.35} />
        </mesh>
        {/* Domo receptor sub-THz dorsal */}
        <mesh position={[0.2, 0.26, 0]}>
          <sphereGeometry args={[0.12, 14, 14]} />
          <meshStandardMaterial color="#F2A673" emissive="#D96B27" emissiveIntensity={0.85} />
        </mesh>
      </group>
    </group>
  );
};

/** Opción Tren de Alta Velocidad 3D sobre vía geométrica. */
const Train3DModel: React.FC<{ yawRad: number }> = ({ yawRad }) => (
  <group rotation={[0, yawRad, 0]}>
    <mesh position={[0, 0.34, 0]}>
      <boxGeometry args={[2.6, 0.46, 0.56]} />
      <meshStandardMaterial color="#FAF3EC" metalness={0.32} roughness={0.32} />
    </mesh>
    <mesh position={[0, 0.36, 0]}>
      <boxGeometry args={[2.45, 0.14, 0.575]} />
      <meshStandardMaterial color="#581C33" metalness={0.25} roughness={0.45} />
    </mesh>
    <mesh position={[1.45, 0.28, 0]} rotation={[0, 0, -0.35]}>
      <boxGeometry args={[0.62, 0.36, 0.52]} />
      <meshStandardMaterial color="#C45B2C" metalness={0.4} roughness={0.35} />
    </mesh>
    <mesh position={[0.35, 0.62, 0]}>
      <sphereGeometry args={[0.12, 14, 14]} />
      <meshStandardMaterial color="#F2A673" emissive="#D96B27" emissiveIntensity={0.85} />
    </mesh>
  </group>
);

export const Scene3D: React.FC<Scene3DProps> = ({ params, rows, currentRow, versionId }) => {
  const vehicleType = useMiraStore((s) => s.vehicleType);
  const setVehicleType = useMiraStore((s) => s.setVehicleType);
  const [camPreset, setCamPreset] = useState<CameraPreset>('persp');
  const [webglReady] = useState<boolean>(() => detectWebGLSupport());
  const controlsRef = useRef<any>(null);

  const scale = 13.5 / Math.max(80, params.offset_m);
  const rxX = (currentRow.rx_x_m ?? params.speed_m_s * currentRow.time_s) * scale;
  const rxZ = (currentRow.rx_y_m ?? params.offset_m) * scale;
  const rxAltY = vehicleType === 'aircraft' ? 3.8 : 0.62;

  const pathPoints = useMemo<[number, number, number][]>(() => {
    if (!rows.length) return [[-8, rxAltY, rxZ], [8, rxAltY, rxZ]];
    const first = rows[0];
    const last = rows[rows.length - 1];
    return [
      [(first.rx_x_m ?? params.speed_m_s * first.time_s) * scale, rxAltY, params.offset_m * scale],
      [(last.rx_x_m ?? params.speed_m_s * last.time_s) * scale, rxAltY, params.offset_m * scale],
    ];
  }, [rows, params.speed_m_s, params.offset_m, rxAltY, rxZ]);

  const isBlocked = Boolean(currentRow.los_blocked);
  const marginOk = (currentRow.margin_db ?? 0) >= 0;
  const staticOk = currentRow.inside_static_threshold;
  const rayColor =
    versionId === 'v0'
      ? staticOk ? '#E28858' : '#A82436'
      : isBlocked ? '#A82436' : marginOk ? '#F27D3B' : '#D99326';

  const hasRain = params.rain_db_km > 0;
  const skyBg = hasRain ? '#78828E' : '#C9D2DC';
  const speedKmh = params.speed_m_s * 3.6;

  if (!webglReady) {
    return (
      <div id="mira-3d-card" className="mira-card" style={{ padding: 10 }}>
        <div className="mira-info-strip" style={{ marginBottom: 10 }}>
          <strong>Respaldo 2D activo:</strong> WebGL no está disponible en este entorno; se presenta la geometría 2D calculada como respaldo automático.
        </div>
        <Scene2DAndReticle params={params} rows={rows} currentRow={currentRow} versionId={versionId} />
      </div>
    );
  }

  return (
    <div id="mira-3d-card" className="mira-card">
      <div className="mira-plot-header">
        <div>
          <div className="mira-plot-title">
            Escena 3D Interactiva · Antena Tx + {vehicleType === 'aircraft' ? 'Avión 3D móvil' : 'Tren 3D móvil'}
          </div>
          <div className="mira-plot-sub">
            Torre reticular y rayo LoS calculados sobre r(t) = [vt, b] · Terreno serrano visual (sin campos EM 3D)
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, color: '#DEC5D0', marginRight: 2 }}>
            <Camera size={12} /> Cámara:
          </span>
          {(
            [
              ['persp', 'Perspectiva'],
              ['top', 'Superior'],
              ['side', 'Lateral'],
            ] as [CameraPreset, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="mira-icon-btn"
              style={camPreset === id ? { background: '#BF4C24', borderColor: '#EA8F63' } : undefined}
              onClick={() => setCamPreset(id)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className={`mira-icon-btn ${vehicleType === 'aircraft' ? 'mira-btn-accent' : ''}`}
            style={vehicleType === 'aircraft' ? { background: '#BF4C24', borderColor: '#EA8F63' } : undefined}
            onClick={() => setVehicleType('aircraft' as VehicleType)}
          >
            <Plane size={12} /> Avión 3D
          </button>
          <button
            type="button"
            className={`mira-icon-btn ${vehicleType === 'train' ? 'mira-btn-accent' : ''}`}
            style={vehicleType === 'train' ? { background: '#BF4C24', borderColor: '#EA8F63' } : undefined}
            onClick={() => setVehicleType('train' as VehicleType)}
          >
            <TrainFront size={12} /> Tren 3D
          </button>
          <span className="mira-badge tabular">
            d = {(currentRow.distance_m ?? params.offset_m).toFixed(2)} m · {isBlocked ? 'NLoS' : 'LoS'}
          </span>
        </div>
      </div>

      <WebGLErrorBoundary
        fallback={(
          <div style={{ padding: 10 }}>
            <div className="mira-info-strip" style={{ marginBottom: 10 }}>
              <strong>Respaldo 2D automático:</strong> no fue posible inicializar WebGL; vista geométrica 2D activa.
            </div>
            <Scene2DAndReticle params={params} rows={rows} currentRow={currentRow} versionId={versionId} />
          </div>
        )}
      >
        <div style={{ width: '100%', height: 332, background: skyBg, position: 'relative' }}>
          <Canvas
            gl={{ preserveDrawingBuffer: true, antialias: true }}
            camera={{ position: [rxX * 0.45 - 10.5, 7.6, rxZ * 0.52 + 13.2], fov: 44 }}
          >
            <CameraRig preset={camPreset} rxX={rxX} rxAltY={rxAltY} rxZ={rxZ} controlsRef={controlsRef} />
          <color attach="background" args={[skyBg]} />
          <fog attach="fog" args={[skyBg, 26, 68]} />
          <ambientLight intensity={hasRain ? 0.72 : 0.92} color="#FFF3E6" />
          <directionalLight position={[14, 22, 12]} intensity={hasRain ? 0.85 : 1.35} color="#FFEAD5" />
          <directionalLight position={[-12, 8, -10]} intensity={0.4} color="#D8C2B8" />

          <TerrainMesh centerZ={rxZ} />
          <RainField intensityDbKm={params.rain_db_km} centerZ={rxZ} />

          {/* Torre transmisora fija con plato parabólico orientado */}
          <TxAntennaTower target={[rxX, rxAltY, rxZ]} />

          {/* Ruta rectilínea del móvil */}
          <Line points={pathPoints} color="#6D3B82" lineWidth={2.2} dashed dashSize={0.55} gapSize={0.3} />

          {/* Rayo LoS geométrico desde bocina del plato al radomo receptor */}
          <Line
            points={[
              [0, 3.48, 0],
              [rxX, rxAltY + (vehicleType === 'aircraft' ? 0.24 : 0.58), rxZ],
            ]}
            color={rayColor}
            lineWidth={3.4}
            dashed={isBlocked}
            dashSize={0.45}
            gapSize={0.25}
          />

          {/* Obstáculo geométrico 3D real cuando obstacle_mode === geometric_segment */}
          {params.obstacle_mode === 'geometric_segment' && (
            <group position={[params.obstacle_x_m * scale, 2.2, params.obstacle_y_m * scale]}>
              <mesh>
                <boxGeometry
                  args={[
                    Math.max(0.55, params.obstacle_half_width_m * 2 * scale),
                    4.4,
                    Math.max(0.55, params.obstacle_half_depth_m * 2 * scale),
                  ]}
                />
                <meshStandardMaterial
                  color={isBlocked ? '#A82436' : '#C45B2C'}
                  transparent
                  opacity={0.62}
                  roughness={0.5}
                />
              </mesh>
            </group>
          )}

          {/* Vehículo móvil 3D (Avión o Tren) */}
          <group position={[rxX, rxAltY, rxZ]}>
            {vehicleType === 'aircraft' ? <Aircraft3DModel yawRad={0} /> : <Train3DModel yawRad={0} />}
          </group>

          <OrbitControls ref={controlsRef} target={[rxX * 0.45, 2.2, rxZ * 0.48]} enableDamping dampingFactor={0.08} />
        </Canvas>

        {/* Tarjetas flotantes de telemetría inspiradas en estación profesional */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(255, 252, 248, 0.92)',
            border: '1px solid #CBB6A5',
            borderRadius: 6,
            padding: '6px 10px',
            fontSize: 11,
            color: '#23151B',
            boxShadow: '0 2px 8px rgba(46,12,25,0.14)',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#4A182B' }}>
            <RadioTower size={13} color="#C45B2C" /> Transmisor fijo (0, 0)
          </div>
          <div className="tabular" style={{ fontSize: 10.5, color: '#5E464F' }}>
            f_c = {(params.frequency_hz / 1e9).toFixed(0)} GHz · P_tx = {params.tx_dbm.toFixed(1)} dBm
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: hasRain ? 'rgba(66, 21, 39, 0.9)' : 'rgba(255, 252, 248, 0.92)',
            border: `1px solid ${hasRain ? '#E28858' : '#CBB6A5'}`,
            borderRadius: 6,
            padding: '5px 10px',
            fontSize: 11,
            color: hasRain ? '#FFF7F0' : '#23151B',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
            <CloudRain size={13} color={hasRain ? '#F2A673' : '#6E565E'} />
            {hasRain ? `Lluvia supuesta: ${params.rain_db_km.toFixed(1)} dB/km` : 'Cielo despejado (γ_R = 0 dB/km)'}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            right: 10,
            bottom: 10,
            background: 'rgba(255, 252, 248, 0.93)',
            border: '1px solid #CBB6A5',
            borderRadius: 6,
            padding: '6px 10px',
            fontSize: 11,
            color: '#23151B',
            boxShadow: '0 2px 8px rgba(46,12,25,0.14)',
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#4A182B' }}>
            {vehicleType === 'aircraft' ? <Plane size={13} color="#C45B2C" /> : <TrainFront size={13} color="#C45B2C" />}
            Receptor móvil ({vehicleType === 'aircraft' ? 'Avión' : 'Tren'})
          </div>
          <div className="tabular" style={{ fontSize: 10.5, color: '#5E464F' }}>
            v = {params.speed_m_s.toFixed(1)} m/s ({speedKmh.toFixed(0)} km/h) · x = {(rxX / scale).toFixed(1)} m
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 10,
            bottom: 10,
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            background: 'rgba(58, 17, 33, 0.88)',
            border: '1px solid #8E4A63',
            borderRadius: 5,
            padding: '4px 9px',
            fontSize: 10.5,
            color: '#FFF6EE',
            pointerEvents: 'none',
          }}
        >
          <span><strong style={{ color: '#F28A4B' }}>— Rayo LoS</strong></span>
          <span><strong style={{ color: '#D3A6E8' }}>--- Trayectoria r(t)</strong></span>
          <span>Escala 1:{Math.round(1 / scale)} m · Rotar / Zoom</span>
        </div>
        </div>
      </WebGLErrorBoundary>
    </div>
  );
};
