import React, { useRef, useState } from 'react';
import { FolderOpen, RotateCcw, Save, Trash2, Upload, X } from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';
import type { MiraParams } from '../types/mira';

interface FieldSpec {
  key: keyof MiraParams;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  scale?: number; // ej. 1e9 para GHz <-> Hz
  assumption: string;
}

const GROUPS: { title: string; badge: string; fields: FieldSpec[] }[] = [
  {
    title: 'Portadora y Geometría',
    badge: 'Física',
    fields: [
      { key: 'frequency_hz', label: 'Frecuencia f_c', unit: 'GHz', min: 1, max: 1000, step: 1, scale: 1e9, assumption: 'Caso demostrativo: 300 GHz; alcance conceptual mmWave/sub-THz/THz.' },
      { key: 'speed_m_s', label: 'Velocidad v (Avión / Tren)', unit: 'm/s', min: 0, max: 250, step: 1, assumption: 'Trayectoria rectilínea uniforme r(t) = [vt, b] (25 m/s = 90 km/h; hasta 250 m/s = 900 km/h).' },
      { key: 'offset_m', label: 'Distancia lateral b', unit: 'm', min: 1, max: 1000, step: 1, assumption: 'Mínima aproximación al transmisor fijo en (0, 0); b > 0.' },
    ],
  },
  {
    title: 'Sincronizador Auxiliar (Adler)',
    badge: 'Fase',
    fields: [
      { key: 'gain_rad_s', label: 'Ganancia K', unit: 'rad/s', min: 0, max: 1500, step: 5, assumption: 'Modelo auxiliar de primer orden dφ/dt = 2πΔf − K sin φ.' },
      { key: 'residual_fraction', label: 'Fracción Doppler residual ρ', unit: '0–1', min: 0, max: 1, step: 0.01, assumption: 'Fracción no compensada del Doppler geométrico (ρ = 0,05 por defecto).' },
      { key: 'initial_phase_rad', label: 'Fase inicial φ₀', unit: 'rad', min: -3.14, max: 3.14, step: 0.1, assumption: 'Permite verificar convergencia desde múltiples condiciones iniciales.' },
    ],
  },
  {
    title: 'Presupuesto RF y Atmósfera',
    badge: 'Supuestos',
    fields: [
      { key: 'tx_dbm', label: 'Potencia Tx', unit: 'dBm', min: -60, max: 50, step: 1, assumption: 'Potencia entregada a la antena transmisora.' },
      { key: 'gains_db', label: 'Ganancias Tx + Rx', unit: 'dB', min: 0, max: 120, step: 1, assumption: 'Ganancia combinada direccional constante (sin lóbulos).' },
      { key: 'sensitivity_dbm', label: 'Sensibilidad Rx', unit: 'dBm', min: -120, max: 0, step: 1, assumption: 'Umbral de potencia requerida para margen M = P_rx − S_rx ≥ 0.' },
      { key: 'gas_db_km', label: 'Gases supuestos γ_g', unit: 'dB/km', min: 0, max: 100, step: 0.5, assumption: '[Supuesto ilustrativo] 10,5 dB/km a 300 GHz; no equivale a ITU-R P.676 completo.' },
      { key: 'rain_db_km', label: 'Lluvia supuesta γ_R', unit: 'dB/km', min: 0, max: 120, step: 0.5, assumption: '[Supuesto ilustrativo] Atenuación por lluvia; no reemplaza tablas ITU-R P.838.' },
      { key: 'obstacle_db', label: 'Pérdida obstáculo L_obs', unit: 'dB', min: 0, max: 60, step: 1, assumption: 'Atenuación adicional al interceptar el obstáculo (o constante en modo continuo).' },
      { key: 'other_loss_db', label: 'Otras pérdidas L_otros', unit: 'dB', min: 0, max: 40, step: 0.5, assumption: 'Pérdidas adicionales de implementación o apuntamiento.' },
    ],
  },
  {
    title: 'Horizonte y Paso Numérico',
    badge: 'RK4',
    fields: [
      { key: 'start_time_s', label: 'Tiempo inicial t₀', unit: 's', min: -20, max: 20, step: 0.5, assumption: 't₀ < 0 permite observar el cruce por t=0 (acercamiento → alejamiento).' },
      { key: 'duration_s', label: 'Horizonte T_sim', unit: 's', min: 0.1, max: 20, step: 0.5, assumption: 'Ventana total de integración RK4.' },
      { key: 'step_s', label: 'Paso numérico h', unit: 's', min: 0.0002, max: 0.05, step: 0.0002, assumption: 'Restricción automática K·h ≤ 0,2 para estabilidad RK4.' },
    ],
  },
];

export const ParameterDrawer: React.FC = () => {
  const {
    params,
    versionId,
    selectedScenario,
    evidence,
    drawerOpen,
    savedScenarios,
    setParam,
    setParamsBulk,
    runSimulation,
    selectScenario,
    restoreNominal,
    setVersionId,
    setDrawerOpen,
    saveCurrentScenario,
    loadSavedScenario,
    deleteSavedScenario,
    importScenarioJson,
  } = useMiraStore();

  const [saveName, setSaveName] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!drawerOpen) return null;

  const scenarios = evidence?.escenarios ?? {};

  const handleImport = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importScenarioJson(text);
    ev.target.value = '';
  };

  return (
    <>
      <div className="mira-drawer-backdrop" onClick={() => setDrawerOpen(false)} />
      <aside className="mira-drawer" aria-label="Panel de parámetros e inputs">
        <div className="mira-drawer-head">
          <span>Parámetros y Escenarios</span>
          <button
            type="button"
            className="mira-btn mira-btn-icon"
            onClick={() => setDrawerOpen(false)}
            aria-label="Cerrar panel de parámetros"
          >
            <X size={14} />
          </button>
        </div>

        <div className="mira-drawer-scroll">
          {/* Escenarios y Versión */}
          <div className="mira-param-box">
            <div className="mira-param-box-head">
              <span>Escenario reproducible</span>
              <span className="mira-tag-soft">6 casos</span>
            </div>
            <div className="mira-field-row">
              <label htmlFor="mira-scenario-sel">Escenario</label>
              <select
                id="mira-scenario-sel"
                className="mira-select"
                value={selectedScenario}
                onChange={(e) => void selectScenario(e.target.value)}
              >
                {Object.entries(scenarios).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.title}
                  </option>
                ))}
                {selectedScenario === 'personalizado' && <option value="personalizado">Personalizado</option>}
              </select>
            </div>
            <div className="mira-field-row">
              <label htmlFor="mira-version-sel">Versión activa</label>
              <select
                id="mira-version-sel"
                className="mira-select"
                value={versionId}
                onChange={(e) => void setVersionId(e.target.value as 'v0' | 'v1')}
              >
                <option value="v1">v1 · Enlace integrado (Fase + Potencia)</option>
                <option value="v0">v0 · Sincronizador semilla (Solo fase)</option>
              </select>
            </div>
            <div className="mira-field-row">
              <label htmlFor="mira-obsmode-sel">Modelo obstáculo</label>
              <select
                id="mira-obsmode-sel"
                className="mira-select"
                value={params.obstacle_mode}
                onChange={(e) => {
                  setParam('obstacle_mode', e.target.value as 'constant' | 'geometric_segment');
                }}
              >
                <option value="constant">Pérdida constante (L_obs)</option>
                <option value="geometric_segment">Bloqueo geométrico 2D LoS/NLoS</option>
              </select>
            </div>

            {params.obstacle_mode === 'geometric_segment' && (
              <div className="mira-subgrid">
                <label>
                  x_obs (m)
                  <input
                    type="number"
                    className="mira-num-input"
                    value={params.obstacle_x_m}
                    step={0.5}
                    onChange={(e) => setParam('obstacle_x_m', Number(e.target.value))}
                  />
                </label>
                <label>
                  y_obs (m)
                  <input
                    type="number"
                    className="mira-num-input"
                    value={params.obstacle_y_m}
                    step={1}
                    onChange={(e) => setParam('obstacle_y_m', Number(e.target.value))}
                  />
                </label>
                <label>
                  Semiancho (m)
                  <input
                    type="number"
                    className="mira-num-input"
                    value={params.obstacle_half_width_m}
                    min={0.5}
                    step={0.5}
                    onChange={(e) => setParam('obstacle_half_width_m', Number(e.target.value))}
                  />
                </label>
              </div>
            )}

            <div className="mira-btn-row" style={{ marginTop: 8 }}>
              <button
                id="mira-btn-simular"
                type="button"
                className="mira-btn mira-btn-primary"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => void runSimulation()}
              >
                Simular ahora
              </button>
              <button
                id="mira-btn-restaurar"
                type="button"
                className="mira-btn"
                onClick={() => void restoreNominal()}
                title="Restaurar escenario nominal"
              >
                <RotateCcw size={13} /> Restaurar
              </button>
            </div>
          </div>

          {/* Grupos de parámetros con dominio, unidad y supuesto */}
          {GROUPS.map((grp) => (
            <details key={grp.title} className="mira-param-box" open>
              <summary className="mira-param-summary">
                <span>{grp.title}</span>
                <span className="mira-tag-soft">{grp.badge}</span>
              </summary>
              <div style={{ paddingTop: 6 }}>
                {grp.fields.map((f) => {
                  const raw = Number(params[f.key]);
                  const disp = f.scale ? raw / f.scale : raw;
                  return (
                    <div key={f.key} className="mira-param-item" title={f.assumption}>
                      <div className="mira-param-top">
                        <span className="mira-param-label">{f.label}</span>
                        <div className="mira-param-input-wrap">
                          <input
                            aria-label={f.label}
                            type="number"
                            className="mira-num-input"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={Number.isFinite(disp) ? Number(disp.toFixed(4)) : 0}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (!Number.isFinite(v)) return;
                              setParam(f.key, (f.scale ? v * f.scale : v) as MiraParams[typeof f.key]);
                            }}
                          />
                          <span className="mira-unit">{f.unit}</span>
                        </div>
                      </div>
                      <input
                        aria-label={`${f.label} deslizador`}
                        type="range"
                        className="mira-range"
                        min={f.min}
                        max={f.max}
                        step={f.step}
                        value={Math.max(f.min, Math.min(f.max, Number.isFinite(disp) ? disp : f.min))}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setParamsBulk({ [f.key]: f.scale ? v * f.scale : v });
                        }}
                        onMouseUp={() => void runSimulation()}
                        onTouchEnd={() => void runSimulation()}
                      />
                      <div className="mira-param-hint">
                        Dom: [{f.min}, {f.max}] {f.unit} · {f.assumption}
                      </div>
                    </div>
                  );
                })}
              </div>
            </details>
          ))}

          {/* Guardar / Cargar Escenarios */}
          <div className="mira-param-box">
            <div className="mira-param-box-head">
              <span>Guardar / Cargar Escenario</span>
              <span className="mira-tag-soft">Local</span>
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <input
                type="text"
                className="mira-text-input"
                placeholder="Nombre del escenario…"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
              />
              <button
                type="button"
                className="mira-btn"
                onClick={() => {
                  saveCurrentScenario(saveName);
                  setSaveName('');
                }}
                title="Guardar escenario local"
              >
                <Save size={13} />
              </button>
              <button
                type="button"
                className="mira-btn"
                onClick={() => fileRef.current?.click()}
                title="Cargar escenario desde archivo JSON"
              >
                <Upload size={13} />
              </button>
              <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => void handleImport(e)} />
            </div>
            {savedScenarios.length > 0 && (
              <div className="mira-saved-list">
                {savedScenarios.slice(0, 5).map((item) => (
                  <div key={item.id} className="mira-saved-item">
                    <button
                      type="button"
                      className="mira-saved-load"
                      onClick={() => void loadSavedScenario(item)}
                      title={`Cargar ${item.name}`}
                    >
                      <FolderOpen size={12} /> {item.name}
                    </button>
                    <button
                      type="button"
                      className="mira-saved-del"
                      onClick={() => deleteSavedScenario(item.id)}
                      aria-label={`Eliminar ${item.name}`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
