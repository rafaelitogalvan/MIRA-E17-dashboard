import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Camera, CloudRain, Grid3X3, Plane, RadioTower, TrainFront } from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';
import { Scene2DAndReticle } from './Scene2DAndReticle';
import type { MiraParams, SimRow, VehicleType } from '../types/mira';

type CameraPreset = 'persp' | 'top' | 'side' | 'tx' | 'rx';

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

/**
 * Control de cámara SIN vibración: solo reposiciona cuando el usuario cambia explícitamente el preset
 * (o la altura base del vehículo), nunca en cada frame de reproducción temporal.
 */
const CameraRig: React.FC<{
  preset: CameraPreset;
  presetTick: number;
  rxX: number;
  rxAltY: number;
  rxZ: number;
  controlsRef: React.MutableRefObject<any>;
}> = ({ preset, presetTick, rxX, rxAltY, rxZ, controlsRef }) => {
  const { camera } = useThree();
  const latestPos = useRef({ rxX, rxAltY, rxZ });
  latestPos.current = { rxX, rxAltY, rxZ };

  useEffect(() => {
    const { rxX: x, rxAltY: y, rxZ: z } = latestPos.current;
    const midZ = 8.8;
    let target: [number, number, number] = [0, y * 0.55 + 1.0, midZ];
    if (preset === 'top') {
      camera.position.set(0.01, 25, midZ);
      target = [0, 0, midZ];
    } else if (preset === 'side') {
      camera.position.set(-16.5, 4.2, midZ);
    } else if (preset === 'tx') {
      camera.position.set(-4.2, 4.5, 4.8);
      target = [0, 3.35, 0];
    } else if (preset === 'rx') {
      camera.position.set(x - 5.2, y + 2.0, z + 4.4);
      target = [x, y, z];
    } else {
      camera.position.set(-18.2, 8.4, 16.5);
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(target[0], target[1], target[2]);
      controlsRef.current.update();
    } else {
      camera.lookAt(target[0], target[1], target[2]);
    }
  }, [preset, presetTick, camera, controlsRef]);

  return null;
};

/** Proyecta la posición 3D del receptor móvil a coordenadas 2D para el callout flotante. */
const CalloutProjector: React.FC<{
  worldPos: [number, number, number];
  onProject: (pos: { x: number; y: number; visible: boolean }) => void;
}> = ({ worldPos, onProject }) => {
  const { camera, size } = useThree();
  const vec = useMemo(() => new THREE.Vector3(), []);
  const lastRef = useRef({ x: -1, y: -1, visible: false });

  useFrame(() => {
    vec.set(worldPos[0], worldPos[1], worldPos[2]).project(camera);
    const visible = vec.z >= -1 && vec.z <= 1;
    const x = Math.round(((vec.x + 1) * 0.5) * size.width);
    const y = Math.round(((-vec.y + 1) * 0.5) * size.height);
    if (
      Math.abs(x - lastRef.current.x) >= 3 ||
      Math.abs(y - lastRef.current.y) >= 3 ||
      visible !== lastRef.current.visible
    ) {
      lastRef.current = { x, y, visible };
      onProject({ x, y, visible });
    }
  });
  return null;
};

/** Envolvente translúcida de la 1.ª zona de Fresnel (100 % cian y 60 % verde) entre Tx y Rx móvil. */
const FresnelEnvelope: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  isBlocked: boolean;
}> = ({ start, end, isBlocked }) => {
  const { mid, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const dir = new THREE.Vector3().subVectors(b, a);
    const length = Math.max(0.2, dir.length());
    const midpoint = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { mid: midpoint, quat: q, len: length };
  }, [start, end]);

  const radiusOuter = Math.min(1.1, Math.max(0.4, len * 0.052));
  const radiusInner = radiusOuter * 0.6;

  return (
    <group position={mid} quaternion={quat}>
      <mesh scale={[radiusOuter, len * 0.5, radiusOuter]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial
          color={isBlocked ? '#DC2626' : '#0EA5E9'}
          transparent
          opacity={0.13}
          roughness={0.25}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh scale={[radiusInner, len * 0.5, radiusInner]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial
          color={isBlocked ? '#D97706' : '#10B981'}
          transparent
          opacity={0.18}
          roughness={0.25}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

/** Obstáculo arquitectónico 3D con aristas CAD nítidas. */
const ArchitecturalObstacle: React.FC<{
  position: [number, number, number];
  size: [number, number, number];
  isBlocked: boolean;
}> = ({ position, size, isBlocked }) => {
  const edgesGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(size[0], size[1], size[2]);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [size]);

  useEffect(() => () => edgesGeo.dispose(), [edgesGeo]);

  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={isBlocked ? '#C43248' : '#C97B4B'}
          transparent
          opacity={0.76}
          roughness={0.55}
          metalness={0.1}
        />
      </mesh>
      <lineSegments geometry={edgesGeo}>
        <lineBasicMaterial color={isBlocked ? '#881337' : '#7C3E1D'} />
      </lineSegments>
    </group>
  );
};

/** Lluvia 3D animada proporcional a params.rain_db_km. */
const RainField: React.FC<{ intensityDbKm: number; centerZ: number }> = ({ intensityDbKm, centerZ }) => {
  const linesRef = useRef<THREE.LineSegments>(null);
  const count = intensityDbKm <= 0 ? 0 : Math.min(680, Math.max(220, Math.round(intensityDbKm * 18)));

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
    const windX = -3.2;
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
      <lineBasicMaterial color="#475569" transparent opacity={0.48} />
    </lineSegments>
  );
};

/**
 * Torre de microondas / sub-THz CAD realista:
 * base de concreto, celosía con arriostramiento en X, plataforma con baranda,
 * reflector parabólico real (LatheGeometry), trípode alimentador, bocina y unidad ODU trasera.
 */
const TxAntennaTower: React.FC<{ target: [number, number, number] }> = ({ target }) => {
  const dishGroupRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const dishGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const r = (i / 16) * 0.62;
      const depth = (r * r) * 0.58;
      pts.push(new THREE.Vector2(r, depth));
    }
    const g = new THREE.LatheGeometry(pts, 32);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);

  const braceSegments = useMemo(() => {
    const segs: number[] = [];
    const tiers = [0.28, 1.15, 2.05, 2.95, 3.8];
    const halfW = [0.56, 0.47, 0.39, 0.32, 0.26];
    for (let t = 0; t < tiers.length - 1; t++) {
      const y0 = tiers[t];
      const y1 = tiers[t + 1];
      const w0 = halfW[t];
      const w1 = halfW[t + 1];
      const c0: [number, number][] = [[-w0, -w0], [w0, -w0], [w0, w0], [-w0, w0]];
      const c1: [number, number][] = [[-w1, -w1], [w1, -w1], [w1, w1], [-w1, w1]];
      for (let face = 0; face < 4; face++) {
        const next = (face + 1) % 4;
        // Horizontal
        segs.push(c1[face][0], y1, c1[face][1], c1[next][0], y1, c1[next][1]);
        // X-bracing
        segs.push(c0[face][0], y0, c0[face][1], c1[next][0], y1, c1[next][1]);
        segs.push(c0[next][0], y0, c0[next][1], c1[face][0], y1, c1[face][1]);
      }
    }
    return new Float32Array(segs);
  }, []);

  useEffect(() => () => dishGeo.dispose(), [dishGeo]);

  useFrame(({ clock }) => {
    if (dishGroupRef.current) {
      dishGroupRef.current.lookAt(target[0], target[1], target[2]);
    }
    if (beaconRef.current) {
      const blink = Math.sin(clock.getElapsedTime() * 3.8) > 0 ? 1.4 : 0.25;
      (beaconRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = blink;
    }
  });

  const cornerLegs: [number, number, number, number][] = [
    [-0.56, -0.56, -0.26, -0.26],
    [0.56, -0.56, 0.26, -0.26],
    [0.56, 0.56, 0.26, 0.26],
    [-0.56, 0.56, -0.26, 0.26],
  ];

  return (
    <group position={[0, 0, 0]}>
      {/* Pedestal y zapata de concreto */}
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <boxGeometry args={[1.65, 0.28, 1.65]} />
        <meshStandardMaterial color="#8C8986" roughness={0.9} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <boxGeometry args={[1.3, 0.06, 1.3]} />
        <meshStandardMaterial color="#6B6866" roughness={0.75} metalness={0.25} />
      </mesh>

      {/* 4 montantes principales de acero galvanizado */}
      {cornerLegs.map(([x0, z0, x1, z1], idx) => {
        const start = new THREE.Vector3(x0, 0.28, z0);
        const end = new THREE.Vector3(x1, 3.82, z1);
        const dir = new THREE.Vector3().subVectors(end, start);
        const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        return (
          <mesh key={idx} position={mid} quaternion={q} castShadow>
            <cylinderGeometry args={[0.038, 0.055, dir.length(), 10]} />
            <meshStandardMaterial color="#7B848E" metalness={0.72} roughness={0.32} />
          </mesh>
        );
      })}

      {/* Arriostramiento en X (celosía estructural) */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[braceSegments, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#64707C" />
      </lineSegments>

      {/* Plataforma técnica y baranda */}
      <mesh position={[0, 3.85, 0]} castShadow>
        <cylinderGeometry args={[0.56, 0.48, 0.1, 18]} />
        <meshStandardMaterial color="#4A5562" metalness={0.62} roughness={0.38} />
      </mesh>
      <mesh position={[0, 4.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.52, 0.018, 8, 24]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Pararrayos superior y baliza aeronáutica */}
      <mesh position={[0, 4.48, 0]}>
        <cylinderGeometry args={[0.02, 0.04, 1.2, 10]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.28} />
      </mesh>
      <mesh ref={beaconRef} position={[0, 5.1, 0]}>
        <sphereGeometry args={[0.085, 14, 14]} />
        <meshStandardMaterial color="#DC2626" emissive="#EF4444" emissiveIntensity={1.1} />
      </mesh>

      {/* Conjunto de antena parabólica sub-THz + ODU trasera orientada al móvil */}
      <group ref={dishGroupRef} position={[0, 3.45, 0]}>
        {/* Unidad exterior RF (ODU) y soporte trasero */}
        <mesh position={[0, 0, -0.22]} castShadow>
          <boxGeometry args={[0.34, 0.38, 0.24]} />
          <meshStandardMaterial color="#DCE1E6" metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.12, 16]} />
          <meshStandardMaterial color="#5A2E45" metalness={0.55} roughness={0.38} />
        </mesh>

        {/* Reflector parabólico real (LatheGeometry) */}
        <mesh geometry={dishGeo} position={[0, 0, -0.02]} castShadow>
          <meshStandardMaterial color="#F7F5F2" metalness={0.35} roughness={0.28} side={THREE.DoubleSide} />
        </mesh>

        {/* Borde protector del radomo */}
        <mesh position={[0, 0, 0.2]}>
          <torusGeometry args={[0.62, 0.025, 10, 32]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.35} />
        </mesh>

        {/* Trípode metálico del alimentador (3 puntales) */}
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, i) => {
          const sx = Math.cos(ang) * 0.54;
          const sy = Math.sin(ang) * 0.54;
          const s = new THREE.Vector3(sx, sy, 0.18);
          const e = new THREE.Vector3(0, 0, 0.54);
          const d = new THREE.Vector3().subVectors(e, s);
          const m = new THREE.Vector3().addVectors(s, e).multiplyScalar(0.5);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
          return (
            <mesh key={i} position={m} quaternion={q}>
              <cylinderGeometry args={[0.014, 0.014, d.length(), 8]} />
              <meshStandardMaterial color="#64748B" metalness={0.75} roughness={0.3} />
            </mesh>
          );
        })}

        {/* Bocina alimentadora sub-THz en el foco */}
        <mesh position={[0, 0, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.075, 0.18, 16]} />
          <meshStandardMaterial color="#B95736" metalness={0.68} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.61]}>
          <sphereGeometry args={[0.042, 12, 12]} />
          <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.85} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Aeronave comercial / ejecutiva 3D esculpida (LatheGeometry + ExtrudeGeometry):
 * fuselaje aerodinámico continuo, alas en flecha con winglets, 2 turbofanes bajo las alas,
 * empenaje en flecha, parabrisas de cabina y domo Satcom/sub-THz dorsal.
 */
const Aircraft3DModel: React.FC<{ yawRad: number }> = ({ yawRad }) => {
  const { fuselageGeo, wingGeo, tailFinGeo, hStabGeo } = useMemo(() => {
    // 1. Fuselaje aerodinámico continuo (de cola x=-1.95 a nariz x=+1.95)
    const fPts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, -1.95),
      new THREE.Vector2(0.07, -1.72),
      new THREE.Vector2(0.15, -1.35),
      new THREE.Vector2(0.22, -0.95),
      new THREE.Vector2(0.24, -0.45),
      new THREE.Vector2(0.245, 0.35),
      new THREE.Vector2(0.24, 0.92),
      new THREE.Vector2(0.21, 1.32),
      new THREE.Vector2(0.15, 1.62),
      new THREE.Vector2(0.08, 1.82),
      new THREE.Vector2(0.0, 1.96),
    ];
    const fGeo = new THREE.LatheGeometry(fPts, 28);
    fGeo.rotateZ(-Math.PI / 2);

    // 2. Ala en flecha derecha (espejada para izquierda)
    const wShape = new THREE.Shape();
    wShape.moveTo(0.45, 0.0);
    wShape.lineTo(-0.42, 0.0);
    wShape.lineTo(-0.78, 1.92);
    wShape.lineTo(-0.48, 1.95);
    wShape.closePath();
    const wGeo = new THREE.ExtrudeGeometry(wShape, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
    wGeo.rotateX(Math.PI / 2);

    // 3. Deriva vertical en flecha
    const tShape = new THREE.Shape();
    tShape.moveTo(-0.98, 0.08);
    tShape.lineTo(-1.72, 0.08);
    tShape.lineTo(-1.98, 0.88);
    tShape.lineTo(-1.62, 0.88);
    tShape.closePath();
    const tGeo = new THREE.ExtrudeGeometry(tShape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
    tGeo.translate(0, 0, -0.0225);

    // 4. Estabilizador horizontal
    const hShape = new THREE.Shape();
    hShape.moveTo(-1.32, 0.0);
    hShape.lineTo(-1.78, 0.0);
    hShape.lineTo(-1.95, 0.72);
    hShape.lineTo(-1.72, 0.74);
    hShape.closePath();
    const hGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    hGeo.rotateX(Math.PI / 2);

    return { fuselageGeo: fGeo, wingGeo: wGeo, tailFinGeo: tGeo, hStabGeo: hGeo };
  }, []);

  useEffect(
    () => () => {
      fuselageGeo.dispose();
      wingGeo.dispose();
      tailFinGeo.dispose();
      hStabGeo.dispose();
    },
    [fuselageGeo, wingGeo, tailFinGeo, hStabGeo],
  );

  return (
    <group rotation={[0, yawRad, 0]}>
      {/* Fuselaje blanco aeronáutico */}
      <mesh geometry={fuselageGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#F8FAFC" metalness={0.35} roughness={0.24} />
      </mesh>

      {/* Franja lateral de librea MIRA (berenjena suave) */}
      <mesh position={[0.05, 0.01, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.248, 0.246, 1.85, 24, 1, true]} />
        <meshStandardMaterial color="#5A2E45" metalness={0.28} roughness={0.38} side={THREE.DoubleSide} />
      </mesh>

      {/* Parabrisas de cabina panorámico */}
      <mesh position={[1.38, 0.13, 0]} scale={[1.45, 0.62, 0.92]}>
        <sphereGeometry args={[0.145, 16, 14]} />
        <meshStandardMaterial color="#1E293B" metalness={0.88} roughness={0.1} />
      </mesh>

      {/* Alas derecha e izquierda + winglets */}
      <mesh geometry={wingGeo} position={[0, -0.02, 0.16]} castShadow>
        <meshStandardMaterial color="#E2E8F0" metalness={0.42} roughness={0.28} />
      </mesh>
      <mesh geometry={wingGeo} position={[0, -0.02, -0.16]} scale={[1, 1, -1]} castShadow>
        <meshStandardMaterial color="#E2E8F0" metalness={0.42} roughness={0.28} />
      </mesh>

      {/* Winglets en puntas de ala */}
      {[2.08, -2.08].map((zTip) => (
        <mesh key={zTip} position={[-0.64, 0.12, zTip]} rotation={[zTip > 0 ? 0.22 : -0.22, 0, 0.28]}>
          <boxGeometry args={[0.28, 0.28, 0.032]} />
          <meshStandardMaterial color="#B95736" metalness={0.35} roughness={0.35} />
        </mesh>
      ))}

      {/* Dos turbinas turbofán bajo las alas */}
      {[0.78, -0.78].map((zEng) => (
        <group key={zEng} position={[0.08, -0.19, zEng]}>
          {/* Pilón de sujeción */}
          <mesh position={[0.02, 0.11, 0]}>
            <boxGeometry args={[0.36, 0.14, 0.05]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.35} />
          </mesh>
          {/* Góndola exterior */}
          <mesh rotation={[0, 0, -Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.115, 0.105, 0.56, 20]} />
            <meshStandardMaterial color="#F1F5F9" metalness={0.48} roughness={0.26} />
          </mesh>
          {/* Labio metálico de admisión */}
          <mesh position={[0.28, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.105, 0.018, 10, 20]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.18} />
          </mesh>
          {/* Núcleo del fan */}
          <mesh position={[0.25, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <cylinderGeometry args={[0.092, 0.092, 0.04, 16]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* Tobera trasera */}
          <mesh position={[-0.31, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <cylinderGeometry args={[0.072, 0.095, 0.14, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Deriva vertical y estabilizadores horizontales */}
      <mesh geometry={tailFinGeo} castShadow>
        <meshStandardMaterial color="#5A2E45" metalness={0.32} roughness={0.36} />
      </mesh>
      <mesh geometry={hStabGeo} position={[0, 0.08, 0.08]}>
        <meshStandardMaterial color="#E2E8F0" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh geometry={hStabGeo} position={[0, 0.08, -0.08]} scale={[1, 1, -1]}>
        <meshStandardMaterial color="#E2E8F0" metalness={0.4} roughness={0.3} />
      </mesh>

      {/* Domo aerodinámico receptor sub-THz dorsal */}
      <mesh position={[0.22, 0.25, 0]} scale={[1.8, 0.55, 0.85]}>
        <sphereGeometry args={[0.11, 16, 14]} />
        <meshStandardMaterial color="#0EA5E9" emissive="#0284C7" emissiveIntensity={0.45} roughness={0.2} metalness={0.3} />
      </mesh>
    </group>
  );
};

/** Tren de alta velocidad aerodinámico (estilo Shinkansen/AVE) con bogies y domo sub-THz. */
const Train3DModel: React.FC<{ yawRad: number }> = ({ yawRad }) => {
  const bodyGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.75, 0.08);
    s.lineTo(1.55, 0.08);
    s.quadraticCurveTo(2.05, 0.1, 2.02, 0.24);
    s.quadraticCurveTo(1.72, 0.52, 1.15, 0.56);
    s.lineTo(-1.52, 0.56);
    s.quadraticCurveTo(-1.82, 0.52, -1.85, 0.22);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3 });
    g.translate(0, 0, -0.28);
    return g;
  }, []);

  useEffect(() => () => bodyGeo.dispose(), [bodyGeo]);

  return (
    <group rotation={[0, yawRad, 0]}>
      {/* Carrocería aerodinámica blanca */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#F8FAFC" metalness={0.35} roughness={0.25} />
      </mesh>
      {/* Banda de ventanas oscuras */}
      <mesh position={[-0.1, 0.36, 0]}>
        <boxGeometry args={[2.55, 0.14, 0.64]} />
        <meshStandardMaterial color="#1E293B" metalness={0.85} roughness={0.15} />
      </mesh>
      {/* Franja inferior terracota/berenjena */}
      <mesh position={[0.02, 0.2, 0]}>
        <boxGeometry args={[3.15, 0.065, 0.635]} />
        <meshStandardMaterial color="#B95736" metalness={0.3} roughness={0.38} />
      </mesh>
      {/* Bogies y ruedas */}
      {[-1.05, 0.95].map((bx) => (
        <mesh key={bx} position={[bx, 0.06, 0]}>
          <boxGeometry args={[0.62, 0.12, 0.52]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.4} />
        </mesh>
      ))}
      {/* Domo sub-THz en techo */}
      <mesh position={[0.28, 0.62, 0]} scale={[1.7, 0.55, 0.85]}>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial color="#0EA5E9" emissive="#0284C7" emissiveIntensity={0.45} />
      </mesh>
    </group>
  );
};

interface Scene3DProps {
  params: MiraParams;
  rows: SimRow[];
  currentRow: SimRow;
  versionId: 'v0' | 'v1';
}

export const Scene3D: React.FC<Scene3DProps> = ({ params, rows, currentRow, versionId }) => {
  const vehicleType = useMiraStore((s) => s.vehicleType);
  const setVehicleType = useMiraStore((s) => s.setVehicleType);

  const [camPreset, setCamPreset] = useState<CameraPreset>('persp');
  const [presetTick, setPresetTick] = useState(0);
  const [showFresnel, setShowFresnel] = useState(true);
  const [calloutPos, setCalloutPos] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false });
  const [webglReady] = useState<boolean>(() => detectWebGLSupport());
  const controlsRef = useRef<any>(null);

  const distM = currentRow.distance_m ?? params.offset_m;
  const vrNow = currentRow.radial_speed_m_s ?? 0;
  const approaching = vrNow <= 0;

  // Rango radial físico [dMin, dMax] mapeado al corredor radial [4.4, 16.5] frente a la antena Tx en (0, 0, 0)
  // Así tanto el avión como el tren se acercan directamente hacia la antena (t < 0) y luego se alejan (t > 0).
  const { dMin, dMax } = useMemo(() => {
    if (!rows.length) return { dMin: params.offset_m, dMax: params.offset_m + 10 };
    const ds = rows.map((r) => r.distance_m ?? params.offset_m);
    const lo = Math.min(...ds);
    const hi = Math.max(...ds);
    return { dMin: lo, dMax: hi > lo + 1e-6 ? hi : lo + 1 };
  }, [rows, params.offset_m]);

  const normRadial = dMax > dMin + 1e-6 ? Math.min(1, Math.max(0, (distM - dMin) / (dMax - dMin))) : 0.5;
  const zNear = 4.6;
  const zFar = 16.4;
  const rxX = 0;
  const rxZ = zNear + normRadial * (zFar - zNear);
  const rxAltY = vehicleType === 'aircraft' ? 3.8 : 0.22;
  const rxDomePos: [number, number, number] = [rxX, rxAltY + (vehicleType === 'aircraft' ? 0.28 : 0.64), rxZ];
  const txHornPos: [number, number, number] = [0, 3.46, 0];

  // Orientación de la proa: hacia la antena (-Z => +PI/2) al acercarse; alejándose (+Z => -PI/2) al alejarse
  const vehicleYawRad = approaching ? Math.PI / 2 : -Math.PI / 2;

  const radialCorridorPts = useMemo<[number, number, number][]>(
    () => [
      [0, rxAltY, zNear],
      [0, rxAltY, zFar],
    ],
    [rxAltY],
  );

  const isBlocked = Boolean(currentRow.los_blocked);
  const marginOk = (currentRow.margin_db ?? 0) >= 0;
  const staticOk = currentRow.inside_static_threshold;
  const rayColor =
    versionId === 'v0'
      ? staticOk ? '#0284C7' : '#DC2626'
      : isBlocked ? '#DC2626' : marginOk ? '#0284C7' : '#D97706';

  const hasRain = params.rain_db_km > 0;
  const sceneBg = '#F4EFEA';
  const speedKmh = params.speed_m_s * 3.6;

  const lambdaM = 299_792_458 / Math.max(1e6, params.frequency_hz);
  const f1MidM = Math.sqrt((lambdaM * distM) / 4);

  const selectPreset = (id: CameraPreset) => {
    setCamPreset(id);
    setPresetTick((n) => n + 1);
  };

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
    <div id="mira-3d-card" className="mira-card" style={{ overflow: 'hidden' }}>
      <div className="mira-3d-toolbar">
        <div className="mira-3d-btn-group">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: '#5A2E45', marginRight: 3 }}>
            <Camera size={12} /> Cámara:
          </span>
          {(
            [
              ['persp', 'General'],
              ['top', 'Superior'],
              ['side', 'Lateral'],
              ['tx', 'Torre Tx'],
              ['rx', 'Móvil Rx'],
            ] as [CameraPreset, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`mira-icon-btn ${camPreset === id ? 'mira-btn-primary' : ''}`}
              onClick={() => selectPreset(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mira-3d-btn-group">
          <button
            type="button"
            className={`mira-icon-btn ${showFresnel ? 'mira-btn-primary' : ''}`}
            onClick={() => setShowFresnel((v) => !v)}
            title="Mostrar u ocultar envolvente de 1.ª zona de Fresnel (100 % y 60 %)"
          >
            <Grid3X3 size={12} /> Fresnel
          </button>
          <button
            type="button"
            className={`mira-icon-btn ${vehicleType === 'aircraft' ? 'mira-btn-primary' : ''}`}
            onClick={() => {
              setVehicleType('aircraft' as VehicleType);
              setPresetTick((n) => n + 1);
            }}
          >
            <Plane size={12} /> Avión
          </button>
          <button
            type="button"
            className={`mira-icon-btn ${vehicleType === 'train' ? 'mira-btn-primary' : ''}`}
            onClick={() => {
              setVehicleType('train' as VehicleType);
              setPresetTick((n) => n + 1);
            }}
          >
            <TrainFront size={12} /> Tren
          </button>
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
        <div className="mira-3d-stage" style={{ background: sceneBg }}>
          <Canvas
            shadows
            gl={{ preserveDrawingBuffer: true, antialias: true }}
            camera={{ position: [-18.2, 8.4, 16.5], fov: 42 }}
          >
            <CameraRig preset={camPreset} presetTick={presetTick} rxX={rxX} rxAltY={rxAltY} rxZ={rxZ} controlsRef={controlsRef} />
            <CalloutProjector worldPos={[rxX, rxAltY + 1.05, rxZ]} onProject={setCalloutPos} />

            <color attach="background" args={[sceneBg]} />
            <fog attach="fog" args={[sceneBg, 32, 82]} />
            <hemisphereLight args={['#FFFFFF', '#D8CEC6', 0.95]} />
            <directionalLight position={[14, 24, 12]} intensity={1.35} color="#FFFDF9" castShadow />
            <directionalLight position={[-14, 10, -10]} intensity={0.45} color="#DCE6F2" />

            {/* Cuadrícula CAD discreta */}
            <gridHelper args={[72, 36, '#CFC2B8', '#E7DED7']} position={[0, 0.01, rxZ * 0.45]} />
            <RainField intensityDbKm={params.rain_db_km} centerZ={rxZ} />

            {/* Torre transmisora fija con antena parabólica real */}
            <TxAntennaTower target={rxDomePos} />

            {/* Corredor radial: acercamiento hacia la antena Tx y alejamiento desde el punto más cercano (CPA) */}
            <Line points={radialCorridorPts} color={approaching ? '#0284C7' : '#B95736'} lineWidth={2.0} dashed dashSize={0.5} gapSize={0.28} />
            {/* Marcador de mínima distancia (CPA en t = 0, d = b) */}
            <mesh position={[0, 0.04, zNear]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.36, 0.54, 28]} />
              <meshBasicMaterial color="#5A2E45" side={THREE.DoubleSide} />
            </mesh>

            {/* Rayo LoS + envolvente 1.ª zona de Fresnel */}
            <Line
              points={[txHornPos, rxDomePos]}
              color={rayColor}
              lineWidth={2.6}
              dashed={isBlocked}
              dashSize={0.45}
              gapSize={0.25}
            />
            {showFresnel && <FresnelEnvelope start={txHornPos} end={rxDomePos} isBlocked={isBlocked} />}

            {/* Obstáculo arquitectónico 3D en el corredor radial */}
            {params.obstacle_mode === 'geometric_segment' && (
              <ArchitecturalObstacle
                position={[isBlocked ? 0 : 2.8, 2.2, (zNear + rxZ) * 0.42]}
                size={[1.4, 4.4, 1.4]}
                isBlocked={isBlocked}
              />
            )}

            {/* Vehículo móvil 3D realista orientado hacia/desde la antena */}
            <group position={[rxX, rxAltY, rxZ]}>
              {vehicleType === 'aircraft' ? (
                <Aircraft3DModel yawRad={vehicleYawRad} />
              ) : (
                <Train3DModel yawRad={vehicleYawRad} />
              )}
            </group>

            <OrbitControls ref={controlsRef} target={[0, 2.2, 8.8]} enableDamping dampingFactor={0.08} />
          </Canvas>

          {/* Callout dinámico proyectado sobre el móvil Rx */}
          {calloutPos.visible && calloutPos.x > 40 && calloutPos.y > 40 && (
            <div className="mira-3d-callout tabular" style={{ left: calloutPos.x, top: calloutPos.y }}>
              <div style={{ fontWeight: 700, color: isBlocked ? '#B4233C' : vrNow <= 0 ? '#0284C7' : '#B95736' }}>
                {vehicleType === 'aircraft' ? 'Avión Rx' : 'Tren Rx'} · {isBlocked ? 'NLoS' : vrNow <= 0 ? 'Acercándose' : 'Alejándose'}
              </div>
              <div>
                d = {distM.toFixed(1)} m · v_r = {vrNow >= 0 ? '+' : ''}{vrNow.toFixed(1)} m/s
              </div>
              <div>
                f_D = {(currentRow.doppler_hz / 1000).toFixed(2)} kHz · {versionId === 'v1' ? `M = ${(currentRow.margin_db ?? 0).toFixed(1)} dB` : `φ = ${currentRow.phase_wrapped_rad.toFixed(2)} rad`}
              </div>
            </div>
          )}

          {/* Badge superior izquierdo */}
          <div className="mira-3d-status-badge">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <RadioTower size={13} color="#B95736" />
              <span>{isBlocked ? 'Obstrucción activa (NLoS)' : marginOk || versionId === 'v0' ? 'Trayectoria directa libre (LoS)' : 'Margen crítico'}</span>
            </div>
            <div className="tabular" style={{ fontSize: 10, color: '#685963', marginTop: 2 }}>
              f_c = {(params.frequency_hz / 1e9).toFixed(0)} GHz · λ = {(lambdaM * 1000).toFixed(2)} mm · P_tx = {params.tx_dbm.toFixed(1)} dBm
            </div>
          </div>

          {/* Badge superior derecho */}
          <div className="mira-3d-status-badge" style={{ left: 'auto', right: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <CloudRain size={13} color={hasRain ? '#0284C7' : '#8E5E76'} />
              <span>{hasRain ? `Lluvia: ${params.rain_db_km.toFixed(1)} dB/km` : 'Cielo despejado'}</span>
            </div>
          </div>

          {/* HUD inferior técnico */}
          <div className="mira-3d-hud-bottom tabular">
            <strong>d = {distM.toFixed(1)} m</strong> · F₁(d/2) = {(f1MidM * 100).toFixed(1)} cm · 0,6 F₁ = {(f1MidM * 60).toFixed(1)} cm · v = {params.speed_m_s.toFixed(1)} m/s ({speedKmh.toFixed(0)} km/h)
          </div>
        </div>
      </WebGLErrorBoundary>
    </div>
  );
};
