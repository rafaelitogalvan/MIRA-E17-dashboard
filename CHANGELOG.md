# Registro de Cambios · MIRA E17

## 1.1.0 · 2026-12-17
- **Rediseño visual integral Borgoña · Pergamino · Terracota:** Nuevo logotipo exclusivo `MiraLogo`, paleta cálida sin cian/azul marino/verde, tarjetas inferiores sincronizadas con minigráficas y 9 rutas independientes (incluyendo `/atmosfera` respaldada por `POST /api/sweep`).
- **Escena 3D avanzada (`Scene3D.tsx`):** Torre reticular fija con plato parabólico orientado dinámicamente, vehículo móvil **Avión 3D** con turbinas y domo receptor (plus opción **Tren 3D**), terreno serrano visual, escalado automático para cualquier distancia y partículas animadas de lluvia proporcionales a `rain_db_km`.
- **Verificación:** `25/25` pruebas Python/API (`POST /api/sweep` incluido), `2/2` Vitest, `0` errores TypeScript y auditoría Playwright limpia across `800×600`, `1366×768` y `1920×1080`.

## 1.0.0 · 2026-12-17
- **Dashboard científico completo (`dashboard/web/` → `dashboard/dist/`):** Interfaz profesional en esquema Deep Ocean Teal (`#07131d` / `#2ee6d6`) con 8 vistas independientes (`/escena`, `/temporal`, `/atlas`, `/versiones`, `/literatura`, `/metricas`, `/trl`, `/sustentacion`), cero CDN, exportación CSV/JSON/PNG/SVG y modo de demostración guiada.
- **Escena geométrica 2D + 3D (`Scene2DAndReticle.tsx`, `Scene3D.tsx`):** Visualización sincronizada en metros de Tx fijo `(0,0)`, Rx móvil `[vt, b]`, obstáculo físico con bloqueo/recuperación y retícula polar de fase Adler.
- **Motor científico (`p1_modelo/core.py`, `versions.py`):** Corrección de fracción residual Doppler en escenario `nominal`, intersección geométrica 2D exacta de obstáculos, intervalos de pérdida y recuperación, y registro único `M0` dinámico.
- **Atlas P2 y métricas (`p2_atlas/atlas.py`, `results/generate.py`):** Láminas regenerables `A01–A06`, contraste archivado MATLAB/Simulink R2026b y cálculo trazable de errores, tiempos (`20` corridas) y robustez (`13` casos, `R = 1,00`).
- **Backend FastAPI (`server.py`) y pruebas (`tests/test_api_and_atlas.py`):** API tipada con caché de Atlas, validación estricta de dominios y suite ampliada a `24` pruebas Python + verificación automatizada en Playwright.
- **Documentación y reporte PDF:** `docs/REPORTE_TECNICO_MIRA_E17.pdf`, `DESIGN_SYSTEM.md`, `MANUAL.md`, `TARJETA_IDENTIDAD.md`, `PADLET.txt`, `BITACORA.md` y `README.md` actualizados con métricas y evidencias verificadas.

## 0.2.0 · 2026-12-17
- Prototipo HTML conectado al motor Python, seis escenarios, animación temporal, exportación CSV/JSON y contraste analítico-numérico de Adler (`14` pruebas).

## 0.1.0 · 2026-12-17
- Auditoría de procedencia inicial, preservación de `legado/` y motor RK4 base.
