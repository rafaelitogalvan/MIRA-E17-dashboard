import { create } from 'zustand';
import type {
  EvidenceData,
  IdentityData,
  IturP838Data,
  LabScenarioResult,
  MiraParams,
  SimulateResponse,
  SweepData,
  VehicleType,
  VersionEntry,
} from '../types/mira';

export const DEFAULT_PARAMS: MiraParams = {
  frequency_hz: 300e9,
  speed_m_s: 3.0,
  offset_m: 100.0,
  gain_rad_s: 100.0,
  residual_fraction: 0.05,
  tx_dbm: 20.0,
  gains_db: 60.0,
  sensitivity_dbm: -70.0,
  gas_db_km: 10.5,
  rain_db_km: 0.0,
  obstacle_db: 0.0,
  other_loss_db: 0.0,
  duration_s: 4.0,
  step_s: 0.001,
  start_time_s: -2.0,
  initial_phase_rad: 0.0,
  obstacle_mode: 'constant',
  obstacle_x_m: 0.0,
  obstacle_y_m: 50.0,
  obstacle_half_width_m: 2.0,
  obstacle_half_depth_m: 8.0,
};

export interface SavedScenarioItem {
  id: string;
  name: string;
  savedAt: string;
  versionId: string;
  params: MiraParams;
}

const STORAGE_KEY = 'mira_e17_saved_scenarios_v1';

function loadSavedFromStorage(): SavedScenarioItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedScenarioItem[]) : [];
  } catch {
    return [];
  }
}

interface MiraStore {
  params: MiraParams;
  versionId: 'v0' | 'v1';
  selectedScenario: string;
  simData: SimulateResponse | null;
  identity: IdentityData | null;
  evidence: EvidenceData | null;
  versionsList: VersionEntry[];
  atlasData: Record<string, unknown> | null;
  literatureData: Record<string, unknown> | null;
  sweepData: SweepData | null;
  iturP838Data: IturP838Data | null;
  labScenarios: LabScenarioResult[];
  openScienceData: Record<string, unknown> | null;
  vehicleType: VehicleType;
  simLoading: boolean;
  simError: string | null;
  timeIndex: number;
  playing: boolean;
  playbackSpeed: number;
  navExpanded: boolean;
  drawerOpen: boolean;
  guidedActive: boolean;
  guidedStep: number;
  savedBeforeGuided: { params: MiraParams; selectedScenario: string; versionId: 'v0' | 'v1' } | null;
  savedScenarios: SavedScenarioItem[];
  runSeq: number;

  bootstrap: () => Promise<void>;
  runSimulation: (overrideParams?: Partial<MiraParams>, overrideVersion?: 'v0' | 'v1') => Promise<void>;
  setParam: <K extends keyof MiraParams>(key: K, val: MiraParams[K]) => void;
  setParamsBulk: (patch: Partial<MiraParams>) => void;
  selectScenario: (key: string) => Promise<void>;
  restoreNominal: () => Promise<void>;
  setVersionId: (v: 'v0' | 'v1') => Promise<void>;
  setTimeIndex: (idx: number) => void;
  stepTime: (delta: number) => void;
  setPlaying: (p: boolean) => void;
  setPlaybackSpeed: (s: number) => void;
  setNavExpanded: (v: boolean) => void;
  setDrawerOpen: (v: boolean) => void;
  setVehicleType: (vt: VehicleType) => void;
  fetchSweep: (overrideParams?: MiraParams) => Promise<void>;
  fetchIturP838: (rainRateMmH?: number, tiltDeg?: number) => Promise<void>;
  fetchLaboratory: () => Promise<void>;
  saveCurrentScenario: (name: string) => void;
  loadSavedScenario: (item: SavedScenarioItem) => Promise<void>;
  deleteSavedScenario: (id: string) => void;
  importScenarioJson: (jsonText: string) => Promise<void>;
  enterGuidedMode: () => Promise<void>;
  setGuidedStep: (step: number) => Promise<void>;
  exitGuidedMode: () => Promise<void>;
  refreshEvidence: () => Promise<void>;
}

const GUIDED_SCENARIO_ORDER = [
  'nominal',
  'alta_movilidad',
  'potencia_insuficiente',
  'bloqueo',
  'lluvia_intensa_supuesta',
  'perdida_umbral_estatico',
];

export const useMiraStore = create<MiraStore>((set, get) => ({
  params: { ...DEFAULT_PARAMS },
  versionId: 'v1',
  selectedScenario: 'nominal',
  simData: null,
  identity: null,
  evidence: null,
  versionsList: [],
  atlasData: null,
  literatureData: null,
  sweepData: null,
  iturP838Data: null,
  labScenarios: [],
  openScienceData: null,
  vehicleType: 'aircraft',
  simLoading: false,
  simError: null,
  timeIndex: 0,
  playing: false,
  playbackSpeed: 1,
  navExpanded: true,
  drawerOpen: true,
  guidedActive: false,
  guidedStep: 0,
  savedBeforeGuided: null,
  savedScenarios: loadSavedFromStorage(),
  runSeq: 0,

  bootstrap: async () => {
    try {
      const [idRes, evRes, verRes] = await Promise.all([
        fetch('/api/identity'),
        fetch('/api/evidence'),
        fetch('/api/versions'),
      ]);
      const [identity, evidence, verJson] = await Promise.all([
        idRes.json(),
        evRes.json(),
        verRes.json(),
      ]);
      set({
        identity,
        evidence,
        versionsList: verJson.versions ?? [],
      });
    } catch (err) {
      set({ simError: err instanceof Error ? err.message : 'Error cargando datos iniciales' });
    }
    await get().runSimulation();
    try {
      const [atlRes, litRes, labRes, caRes] = await Promise.all([
        fetch('/api/atlas'),
        fetch('/api/literature'),
        fetch('/api/laboratory'),
        fetch('/api/ciencia-abierta'),
      ]);
      const [atlasData, literatureData, labJson, openScienceData] = await Promise.all([
        atlRes.json(),
        litRes.json(),
        labRes.json(),
        caRes.json(),
      ]);
      set({
        atlasData,
        literatureData,
        labScenarios: labJson.scenarios ?? [],
        openScienceData,
      });
    } catch {
      // ignore secondary preload errors
    }
    void get().fetchIturP838(25, 0);
  },

  runSimulation: async (overrideParams, overrideVersion) => {
    const seq = get().runSeq + 1;
    const nextParams = { ...get().params, ...(overrideParams ?? {}) };
    const nextVersion = overrideVersion ?? get().versionId;

    // Ajuste automático seguro de paso si K * step > 0.2
    if (nextParams.gain_rad_s * nextParams.step_s > 0.2 && nextParams.gain_rad_s > 0) {
      nextParams.step_s = Number((0.15 / nextParams.gain_rad_s).toFixed(6));
    }

    set({
      params: nextParams,
      versionId: nextVersion,
      simLoading: true,
      simError: null,
      runSeq: seq,
    });

    try {
      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...nextParams, version_id: nextVersion }),
      });
      const json = await res.json();
      if (get().runSeq !== seq) return; // Descartar respuesta obsoleta
      if (!res.ok) {
        set({ simLoading: false, simError: json.error ?? 'Error en simulación' });
        return;
      }
      const prevIdx = get().timeIndex;
      const maxIdx = Math.max(0, (json.rows?.length ?? 1) - 1);
      set({
        simData: json,
        simLoading: false,
        simError: null,
        timeIndex: Math.min(prevIdx, maxIdx),
      });
      void get().fetchSweep(nextParams);
    } catch (err) {
      if (get().runSeq !== seq) return;
      set({
        simLoading: false,
        simError: err instanceof Error ? err.message : 'Error de red con el servidor Python',
      });
    }
  },

  setParam: (key, val) => {
    set((st) => ({
      params: { ...st.params, [key]: val },
      selectedScenario: 'personalizado',
    }));
  },

  setParamsBulk: (patch) => {
    set((st) => ({
      params: { ...st.params, ...patch },
      selectedScenario: 'personalizado',
    }));
  },

  selectScenario: async (key) => {
    const ev = get().evidence;
    const preset = ev?.escenarios?.[key];
    if (!preset) return;
    set({ selectedScenario: key, playing: false, timeIndex: 0 });
    await get().runSimulation({ ...preset.parameters });
  },

  restoreNominal: async () => {
    set({ selectedScenario: 'nominal', playing: false, timeIndex: 0, versionId: 'v1' });
    await get().runSimulation({ ...DEFAULT_PARAMS }, 'v1');
  },

  setVersionId: async (v) => {
    set({ versionId: v });
    await get().runSimulation(undefined, v);
  },

  setTimeIndex: (idx) => {
    const maxIdx = Math.max(0, (get().simData?.rows?.length ?? 1) - 1);
    set({ timeIndex: Math.max(0, Math.min(idx, maxIdx)) });
  },

  stepTime: (delta) => {
    const rows = get().simData?.rows ?? [];
    if (!rows.length) return;
    const next = get().timeIndex + delta;
    if (next >= rows.length) {
      set({ timeIndex: 0 });
    } else if (next < 0) {
      set({ timeIndex: rows.length - 1 });
    } else {
      set({ timeIndex: next });
    }
  },

  setPlaying: (p) => set({ playing: p }),
  setPlaybackSpeed: (s) => set({ playbackSpeed: s }),
  setNavExpanded: (v) => set({ navExpanded: v }),
  setDrawerOpen: (v) => set({ drawerOpen: v }),
  setVehicleType: (vt) => set({ vehicleType: vt }),

  fetchSweep: async (overrideParams) => {
    try {
      const p = overrideParams ?? get().params;
      const res = await fetch('/api/sweep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p),
      });
      if (!res.ok) return;
      const sweepData = (await res.json()) as SweepData;
      set({ sweepData });
    } catch {
      // ignore optional sweep preload failure
    }
  },

  fetchIturP838: async (rainRateMmH = 25, tiltDeg = 0) => {
    try {
      const p = get().params;
      const res = await fetch('/api/itur/p838', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          frequency_ghz: p.frequency_hz / 1e9,
          rain_rate_mm_h: rainRateMmH,
          tilt_deg: tiltDeg,
          elevation_deg: 0,
        }),
      });
      if (!res.ok) return;
      const iturP838Data = (await res.json()) as IturP838Data;
      set({ iturP838Data });
    } catch {
      // ignore
    }
  },

  fetchLaboratory: async () => {
    try {
      const res = await fetch('/api/laboratory');
      if (!res.ok) return;
      const json = await res.json();
      set({ labScenarios: json.scenarios ?? [] });
    } catch {
      // ignore
    }
  },

  saveCurrentScenario: (name) => {
    const item: SavedScenarioItem = {
      id: `MIRA-${Date.now().toString(36).toUpperCase()}`,
      name: name.trim() || `Escenario ${get().savedScenarios.length + 1}`,
      savedAt: new Date().toISOString(),
      versionId: get().versionId,
      params: { ...get().params },
    };
    const next = [item, ...get().savedScenarios];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    set({ savedScenarios: next });
  },

  loadSavedScenario: async (item) => {
    set({ selectedScenario: 'personalizado', playing: false, timeIndex: 0 });
    await get().runSimulation({ ...item.params }, (item.versionId as 'v0' | 'v1') || 'v1');
  },

  deleteSavedScenario: (id) => {
    const next = get().savedScenarios.filter((s) => s.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    set({ savedScenarios: next });
  },

  importScenarioJson: async (jsonText) => {
    const parsed = JSON.parse(jsonText);
    const p = parsed.parameters ?? parsed.params ?? parsed;
    await get().runSimulation(p);
  },

  enterGuidedMode: async () => {
    const st = get();
    if (!st.guidedActive) {
      set({
        savedBeforeGuided: {
          params: { ...st.params },
          selectedScenario: st.selectedScenario,
          versionId: st.versionId,
        },
        guidedActive: true,
        guidedStep: 0,
      });
    }
    await get().selectScenario(GUIDED_SCENARIO_ORDER[0]);
  },

  setGuidedStep: async (step) => {
    const clamped = Math.max(0, Math.min(step, GUIDED_SCENARIO_ORDER.length - 1));
    set({ guidedStep: clamped });
    await get().selectScenario(GUIDED_SCENARIO_ORDER[clamped]);
  },

  exitGuidedMode: async () => {
    const snap = get().savedBeforeGuided;
    set({ guidedActive: false, guidedStep: 0, savedBeforeGuided: null, playing: false });
    if (snap) {
      set({ selectedScenario: snap.selectedScenario, versionId: snap.versionId });
      await get().runSimulation(snap.params, snap.versionId);
    }
  },

  refreshEvidence: async () => {
    const evRes = await fetch('/api/evidence');
    const evidence = await evRes.json();
    set({ evidence });
  },
}));
