# MIRA · Modelado e Ingeniería de Radioenlaces Avanzados (`E17`)

**Pregunta Faro aprobada:**
¿Cómo podemos modelar y simular un radioenlace móvil de alta frecuencia para identificar en qué condiciones de movimiento, atmósfera y geometría se mantiene la sincronización y llega suficiente potencia al receptor?

Estación científica de modelado, simulación y evaluación de madurez tecnológica (TRL) desarrollada para el caso **E17** (Sheyla Castañeda Rubio, Maestría en Ingeniería — M&S 2026-II, Universidad del Magdalena). El caso demostrativo opera a **300 GHz** con alcance conceptual en bandas **mmWave, sub-THz y THz** (sin extrapolación automática entre bandas).

![Escena 2D MIRA Explorador](docs/figuras/escena_2d.png)

## Inicio rápido

Requisitos: Python `3.12+` (`fastapi`, `uvicorn`, `pydantic`, `reportlab`). Desde la raíz `MIRA_E17`:

```powershell
python server.py
```

El servidor imprime la URL local (por defecto `http://127.0.0.1:8765/`). El frontend ya viene compilado en `dashboard/dist/` con todas las fuentes KaTeX, Plotly y escena 3D empacadas **100 % locales sin CDN**.

## Arquitectura del paquete

- `p1_modelo/core.py`: fuente única de verdad en unidades SI (geometría `r(t)=[vt, b]`, Doppler `f_D(t)`, lazo auxiliar de Adler `dphi/dt = 2*pi*rho*f_D(t) - K*sin(phi)` por RK4, balance de potencia `L_FS + A_gases + A_lluvia + L_obs + L_otros` e intersección geométrica 2D exacta de obstáculos).
- `p1_modelo/versions.py`: registro único de versiones `M0` (`v0`, `v1`, `lit-Adler1946`) consumido por `/api/versions` y `/api/compare`.
- `p2_atlas/`: generador de láminas `A01–A06` (`atlas.py`, `adler_reference.py`) y salidas SVG/JSON en `p2_atlas/output/`.
- `p3_dashboard/data/`: identidad (`identidad.json`) y escenarios reproducibles (`escenarios.json`).
- `dashboard/web/`: aplicación React 19 + TypeScript estricto + Vite + Plotly.js + KaTeX + Three.js (`@react-three/fiber` / `@react-three/drei`) compilada hacia `dashboard/dist/`.
- `server.py`: servidor FastAPI que sirve la API científica y la SPA local.
- `legado/`: material original del Atlas MATLAB/Simulink v0.4 preservado sin modificaciones.

## Verificación y regeneración

```powershell
python -m unittest discover -s tests -v
python p2_atlas/atlas.py
python results/generate.py
python docs/build_report.py
```

Para desarrollo o auditoría de interfaz en `dashboard/web/`:

```powershell
npm test
npm run build
node verify_mira.mjs
```

- **Pruebas Python/API (`tests/test_core.py`, `tests/test_api_and_atlas.py`):** `24/24` aprobadas (`Ran 24 tests in 4.592s OK`).
- **Métricas calculadas (`results/metricas.json`):** `A=A = 0,0 rad`, Adler analítico vs RK4 `1,872e-10 rad`, convergencia de paso `5,642e-04 rad`, `t50(v1) = 7,39 ms`, `t95(v1) = 9,00 ms` (20 ejecuciones), robustez `R = 1,00 (13/13)`.
- **Auditoría visual Playwright:** `0` errores de consola, `0` errores de página, `0` fallos de red y `scrollX = 0` en todas las vistas (`800×600`, `1366×768` y `1920×1080`).

![Vista 3D Geométrica MIRA](docs/figuras/escena_3d.png)

## Honestidad científica y pendientes reales

1. **Datos experimentales de Niigata (`mediciones.xlsx`):** El archivo no venía en el paquete legado; el script `E17_maestro_300GHz.m` generaba 23 puntos sintéticos como `FSPL - 3,02 dB` (`R² = 1`). La consulta HTTPS estricta a Niigata falló por verificación TLS y tiempo de espera; no se desactivó TLS ni se redistribuyeron datos externos. La validación experimental permanece **pendiente**.
2. **Atenuación atmosférica:** Los coeficientes por gases y lluvia en `v1` son parámetros ilustrativos explícitos, no tablas espectrales completas de ITU-R P.676/P.838.
3. **MATLAB / Simulink:** No disponible en este equipo (`legado/` se conserva intacto; la lámina `A06` lee los resultados archivados de `comparacion_simulink_ode45.csv`).
4. **Prueba cruzada E05 y utilidad con usuario:** Plantilla lista sin firmar en [docs/ACTA_E05.md](docs/ACTA_E05.md). Con la evidencia actual se sostiene **TRL 3** (`results/trl.json`).

## Entregables documentales

- [Reporte técnico PDF](docs/REPORTE_TECNICO_MIRA_E17.pdf) y [fuente Markdown](docs/REPORTE_TECNICO.md)
- [Manual de uso](docs/MANUAL.md) · [Tarjeta de identidad](docs/TARJETA_IDENTIDAD.md) · [Design System](docs/DESIGN_SYSTEM.md)
- [Auditoría de origen](AUDITORIA_MIRA.md) · [Archivos pendientes](docs/ARCHIVOS_PENDIENTES.md) · [Acta E05 en blanco](docs/ACTA_E05.md)
- [Texto Padlet](docs/PADLET.txt) · [Bitácora](BITACORA.md) · [Changelog](CHANGELOG.md)
