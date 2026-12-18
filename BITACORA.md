# Bitácora Técnica · MIRA E17

- **2026-12-17 (v0.1.0 – v0.2.2):** Preservación íntegra de `legado/`, auditoría inicial del respaldo sintético de 23 puntos (`FSPL − 3,02 dB`), construcción del motor temporal RK4 inicial, 14 pruebas unitarias, referencia analítica de Adler (`p2_atlas/adler_reference.py`) y prototipo HTML inicial.
- **2026-12-17 (Auditoría de origen y red):** Verificación de enlaces hacia Niigata (`https://radio.eng.niigata-u.ac.jp/datasets/sub-thz/`) con TLS estricto (rechazo de certificado y timeout); se mantuvo la política de no desactivar TLS y dejar la validación experimental como pendiente.
- **2026-12-17 (Reconstrucción científica v1.0.0):**
  - Modularización completa de `p1_modelo/core.py` (descomposición de pérdidas SI, bloqueo geométrico 2D por segmento Liang-Barsky, separación de potencia vs sincronización, intervalos de pérdida/recuperación y recomendaciones con límites explícitos).
  - Actualización del registro `p1_modelo/versions.py` (`v0`, `v1`, `lit-Adler1946`) y regenerador `p2_atlas/atlas.py` (láminas `A01–A06` + lectura de archivo legado Simulink/ode45).
  - Sustitución total del prototipo HTML por la estación científica **MIRA Explorador** en React 19 + TypeScript estricto + Plotly.js + KaTeX + Three.js (`dashboard/web/` compilado sin CDN hacia `dashboard/dist/`) servida por FastAPI (`server.py`).
  - Verificación integral: `24/24` pruebas Python/API, `2/2` Vitest, `0` errores TypeScript, auditoría Playwright en `800×600`, `1366×768` y `1920×1080` con `0` errores de consola/página/red y captura verificada de vista 2D, vista 3D geométrica, temporal, Atlas, versiones, literatura, métricas, TRL y modo sustentación.
  - Compilación del reporte técnico PDF (`docs/REPORTE_TECNICO_MIRA_E17.pdf`), manual, design system, tarjeta de identidad, acta E05 en blanco y respaldo reproducible en ZIP/GitHub privado.
- **2026-12-17 (Rediseño visual v1.1.0 y modelado 3D realista):**
  - Migración completa del tema visual a esquema Borgoña Vino, Crema Pergamino y Terracota Quemado (`mira.css`, `plotTheme.ts`, `MiraLogo.tsx`) diferenciándolo totalmente de referencias previas.
  - Implementación de torre reticular 3D con reflector parabólico articulado, **Avión 3D** / **Tren 3D**, terreno serrano y lluvia animada proporcional a `rain_db_km`, además de la vista **Atmósfera y Geometría** (`/atmosfera`) conectada a `POST /api/sweep` (`p1_modelo/core.py`).
  - Reejecución completa tras el último cambio: `25/25` pruebas Python/API, `2/2` Vitest, compilación Vite local y auditoría Playwright en `800×600`, `1366×768` y `1920×1080` con `0` errores.
