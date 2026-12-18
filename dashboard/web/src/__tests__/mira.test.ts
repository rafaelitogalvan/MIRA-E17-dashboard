import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, useMiraStore } from '../store/useMiraStore';
import { NAV_ITEMS } from '../components/NavRail';

describe('MIRA Explorador store y rutas', () => {
  it('mantiene caso demostrativo a 300 GHz y 11 vistas independientes', () => {
    expect(DEFAULT_PARAMS.frequency_hz).toBe(300e9);
    expect(NAV_ITEMS.length).toBe(11);
    expect(NAV_ITEMS.some((n) => n.path === '/inicio')).toBe(true);
    expect(NAV_ITEMS.some((n) => n.path === '/geometria')).toBe(true);
    expect(NAV_ITEMS.some((n) => n.path === '/atmosfera')).toBe(true);
    expect(NAV_ITEMS.some((n) => n.path === '/sincronizacion')).toBe(true);
    expect(NAV_ITEMS.some((n) => n.path === '/laboratorio')).toBe(true);
    expect(NAV_ITEMS.some((n) => n.path === '/ciencia-abierta')).toBe(true);
  });

  it('actualiza parámetros locales marcando escenario como personalizado', () => {
    useMiraStore.getState().setParam('rain_db_km', 25);
    const st = useMiraStore.getState();
    expect(st.params.rain_db_km).toBe(25);
    expect(st.selectedScenario).toBe('personalizado');
  });
});
