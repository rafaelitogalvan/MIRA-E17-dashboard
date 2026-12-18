export type ObstacleMode = 'constant' | 'geometric_segment';
export type VehicleType = 'aircraft' | 'train';

export interface SweepData {
  t_ref_s: number;
  t_end_s: number;
  rain_sweep: {
    rain_db_km: number;
    margin_closest_db: number;
    margin_end_db: number;
    rain_loss_closest_db: number;
    total_loss_closest_db: number;
  }[];
  offset_sweep: {
    offset_m: number;
    fspl_db: number;
    gas_loss_db: number;
    rain_loss_db: number;
    margin_closest_db: number;
    critical_gain_rad_s: number;
    max_residual_doppler_hz: number;
  }[];
}

export interface IturP838Data {
  standard: string;
  method: string;
  units: { frequency: string; rain_rate: string; gamma_R: string };
  point: {
    frequency_ghz: number;
    tilt_deg: number;
    elevation_deg: number;
    k_H: number;
    k_V: number;
    alpha_H: number;
    alpha_V: number;
    k: number;
    alpha: number;
    rain_rate_mm_h: number;
    gamma_R_db_km: number;
    gamma_H_db_km: number;
    gamma_V_db_km: number;
  };
  by_rain: { rain_rate_mm_h: number; gamma_R_db_km: number; gamma_H_db_km: number; gamma_V_db_km: number }[];
  by_freq: { frequency_ghz: number; gamma_R_db_km: number; gamma_H_db_km: number; gamma_V_db_km: number }[];
  p676_note: { standard: string; implemented: boolean; reason: string };
}

export interface LabScenarioResult {
  id: string;
  title: string;
  question: string;
  expected: string;
  limit: string;
  parameters: MiraParams;
  summary: SimSummary;
  rows: SimRow[];
}

export interface MiraParams {
  frequency_hz: number;
  speed_m_s: number;
  offset_m: number;
  gain_rad_s: number;
  residual_fraction: number;
  tx_dbm: number;
  gains_db: number;
  sensitivity_dbm: number;
  gas_db_km: number;
  rain_db_km: number;
  obstacle_db: number;
  other_loss_db: number;
  duration_s: number;
  step_s: number;
  start_time_s: number;
  initial_phase_rad: number;
  obstacle_mode: ObstacleMode;
  obstacle_x_m: number;
  obstacle_y_m: number;
  obstacle_half_width_m: number;
  obstacle_half_depth_m: number;
}

export interface SimRow {
  time_s: number;
  rx_x_m?: number;
  rx_y_m?: number;
  radial_speed_m_s?: number;
  direction_label?: string;
  distance_m?: number;
  doppler_hz: number;
  residual_doppler_hz: number;
  phase_rad: number;
  phase_wrapped_rad: number;
  phase_slope_rad_s: number;
  inside_static_threshold: boolean;
  los_blocked?: boolean;
  clearance_m?: number;
  fspl_db?: number;
  gas_loss_db?: number;
  rain_loss_db?: number;
  obstacle_loss_db?: number;
  other_loss_db?: number;
  total_loss_db?: number;
  rx_dbm?: number;
  margin_db?: number;
  equilibrium_rad?: number | null;
}

export interface IntervalItem {
  start_s: number;
  end_s: number;
  duration_s: number;
}

export interface RecommendationItem {
  eje: string;
  accion: string;
  limitacion: string;
}

export interface SimSummary {
  power_ok_all_horizon: boolean;
  sync_ok_last_20_percent: boolean;
  static_threshold_ok_all: boolean;
  phase_slips_total: number;
  phase_slips_last_20_percent: number;
  max_phase_slope_last_20_percent_rad_s: number;
  min_margin_db: number;
  max_margin_db: number;
  max_abs_residual_doppler_hz: number;
  critical_gain_static_rad_s: number;
  locking_margin_hz: number | null;
  power_outage_intervals: IntervalItem[];
  power_outage_pct: number;
  static_outage_intervals: IntervalItem[];
  static_outage_pct: number;
  los_blocked_intervals: IntervalItem[];
  dynamic_slip_intervals: IntervalItem[];
  dynamic_regime: string;
  recommendations: RecommendationItem[];
  service_exploratory: boolean;
  criterion: string;
}

export interface SimulateResponse {
  version_id: string;
  parameters: MiraParams;
  sample_count: number;
  summary: SimSummary | null;
  rows: SimRow[];
  scenario_presets?: Record<string, { title: string; question: string; expected: string; limit: string }>;
}

export interface IdentityData {
  paquete: string;
  nombre_completo: string;
  modelo_p1: string;
  dashboard: string;
  version_dashboard: string;
  usuario: string;
  decision: string;
  proposito: string;
  pregunta_faro: string;
  caso_demostrativo: string;
  alcance_conceptual: string;
  nota_otfs: string;
  autoria: {
    estudiante: string;
    codigo: string;
    triada: string;
    bina: string;
    curso: string;
  };
  respaldo: string;
}

export interface VersionEntry {
  id: string;
  kind: 'own' | 'external';
  semver: string;
  title: string;
  outputs: string[];
  all_outputs?: string[];
  equations_latex?: string[];
  reason: string;
  changes?: string;
  doi?: string;
  citation_apa?: string;
  exclusive_params?: string[];
}

export interface CompareResponse {
  left: {
    id: string;
    meta: VersionEntry;
    only_outputs: string[];
    rows: SimRow[];
  };
  right: {
    id: string;
    meta: VersionEntry;
    only_outputs: string[];
    rows: SimRow[];
  };
  common_declared_outputs: string[];
  common_numeric_outputs: string[];
  max_abs_diff_by_output: Record<string, number>;
  max_abs_common_diff: number;
  identical_inputs: boolean;
}

export interface EvidenceData {
  metricas: {
    generated_at: string;
    machine: string;
    python: string;
    script: string;
    error: {
      reference: string;
      max_abs_rad: number;
      adler_analytic_max_abs_rad: number;
      step_refinement_max_abs_rad: number;
      experimental: string;
    };
    compute_time_v0: { median_ms: number; p95_ms: number; runs: number; task: string };
    compute_time_v1: { median_ms: number; p95_ms: number; runs: number; task: string };
    robustness: {
      R: number;
      passed: number;
      total: number;
      threshold_green: number;
      step_comparison_s: number[];
      max_abs_phase_rad: number;
      cases: { name: string; consistent: boolean }[];
    };
    utility: { status: string; exploratory_comparison: string };
  };
  trl: {
    nivel_actual: number;
    etiqueta_actual: string;
    sustento: { trl: number; nombre: string; estado: string; evidencia: string; detalle: string }[];
    limite: string;
    hitos: { nivel: number; fecha_propuesta: string; entregable: string; criterio: string; riesgo: string; recurso: string }[];
  };
  escenarios: Record<
    string,
    {
      title: string;
      question: string;
      expected: string;
      limit: string;
      parameters: MiraParams;
      source: string;
      csv: string;
      min_margin_db: number;
      power_ok_all_horizon: boolean;
      sync_ok_last_20_percent: boolean;
      static_threshold_ok_all: boolean;
      phase_slips_total: number;
      service_exploratory: boolean;
      dynamic_regime: string;
    }
  >;
}
