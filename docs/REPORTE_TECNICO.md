# Reporte Técnico · MIRA E17 v1.2.0

## 1. Identidad, Propósito y Pregunta Faro

**Marca:** MIRA — Modelado e Ingeniería de Radioenlaces Avanzados (`MIRA Enlace v1.0.0`, tablero `MIRA Explorador v1.2.0`).
**Autoría:** Sheyla Castañeda Rubio (`E17`) · Tríada `T4` · Bina `E17 + E05` · Maestría en Ingeniería, M&S 2026-II, Universidad del Magdalena.
**Caso demostrativo:** `300 GHz` (extensible conceptualmente a bandas mmWave, sub-THz y THz sin extrapolación automática entre bandas).

**Pregunta Faro aprobada:**
¿Cómo podemos modelar y simular un radioenlace móvil de alta frecuencia para identificar en qué condiciones de movimiento, atmósfera y geometría se mantiene la sincronización y llega suficiente potencia al receptor?

## 2. Formulación Matemática (Fuente Única de Verdad en `p1_modelo/`)

El núcleo científico Python (`p1_modelo/core.py` y `p1_modelo/itur.py`) opera en unidades SI con separación estricta entre potencia y sincronización:

- **Geometría, velocidad radial y Doppler:** Transmisor fijo en `(0, 0)` m y receptor móvil en `r(t) = [v*t, b]` m (`b > 0`). La distancia es `d(t) = sqrt((v*t)^2 + b^2)`, la velocidad radial es `v_r(t) = (v^2 * t) / d(t)` (`Acercamiento` para `t < 0`, `Alejamiento` para `t > 0`) y el Doppler geométrico es `f_D(t) = -(f_c / c) * v_r(t)` [Hz].
- **Atmósfera y potencia (`v1` + `p1_modelo/itur.py`):** Implementa de forma exacta **ITU-R P.838-3 (2005)** (`Tablas 1–4`, válido de `1` a `1000 GHz`) para atenuación específica por lluvia `gamma_R = k * R^alpha` [dB/km] en polarización horizontal, vertical y circular. Para gases (`ITU-R P.676-13`), MIRA mantiene configurable `gamma_g` (`10,5 dB/km` ilustrativo a 300 GHz) como aproximación explícita al no incluir las tablas espectroscópicas completas del Anexo 1 (`44` líneas de O2 y `35` de H2O). El modo `geometric_segment` aplica intersección exacta Liang-Barsky 2D para entrada/salida de sombra LoS.
- **Lazo de fase auxiliar (Adler):** `dphi/dt = 2*pi*rho*f_D(t) - K*sin(phi)`, integrado por `RK4`. Se separan fase continua `phi(t)`, fase envuelta `[-pi, pi)`, equilibrio instantáneo `phi_s = arcsin(r)` y estabilidad local `lambda = -K*cos(phi_s)`. El umbral `|2*pi*Delta_f| <= K` solo aplica a `Delta_f` constante y no prueba enganche con Doppler variable.

## 3. Auditoría de Procedencia, Datos y Respaldo Recuperable

1. **Datos experimentales (`mediciones.xlsx`):** El paquete legado no incluía `mediciones.xlsx`; `legado/matlab/E17_maestro_300GHz.m` generaba 23 puntos como `FSPL - 3,02 dB` (`R² = 1`). Esos puntos permanecen etiquetados como **respaldo sintético**, no como mediciones reales. La consulta HTTPS estricta a Niigata (`https://radio.eng.niigata-u.ac.jp/datasets/sub-thz/`) falló por verificación TLS y tiempo de espera; no se desactivó TLS ni se redistribuyeron datos sin licencia.
2. **MATLAB / Simulink:** No hay MATLAB/Simulink instalado en `PATH`. Se preservó íntegra `legado/` y la lámina A06 lee `legado/matlab/resultados/comparacion_simulink_ode45.csv` (MATLAB R2026b). Además se conserva la rama de respaldo `backup/v1.1.0` en Git.

## 4. Verificación, Métricas Calculadas y Pruebas Ejecutadas

- **Pruebas unitarias y API Python (`python -m unittest discover -s tests -v`):** `27/27` aprobadas (incluye pruebas de `ITU-R P.838-3`, cinemática radial `v_r(t)`, `/api/sweep`, `/api/itur/p838`, `/api/laboratory` y `/api/ciencia-abierta`, además de Adler, convergencia, 3 CI, bloqueo 2D, `A=A < 1e-12` y registro dinámico).
- **Atlas Dinámico P2 (`python p2_atlas/atlas.py`):** Láminas `A01–A06` regeneradas (`A01 max_drift_err = 1,1005e-02`, histéresis `2,6432e-12 rad`, `A05 step_err = 5,6423e-04 rad`).
- **Reproducción Adler (1946):** `19` puntos en `r en [-0,9; 0,9]` con error máximo analítico vs RK4 de `1,872e-10 rad`.
- **Tiempos y robustez (`results/generate.py`):** `v0` `t50 = 0,009 ms`, `v1` `t50 = 7,39 ms` / `t95 = 9,00 ms` (20 corridas); robustez `R = 1,00 (13/13)`.
- **Frontend y Playwright (`11` vistas completas):** Paleta `#491E34 / #BF4C24 / #F8F1E7 / #A66B83 / #292229`, `tsc --noEmit` (`0` errores), `Vitest 2/2`, compilación sin CDN (`dashboard/dist/`), auditoría Playwright en `800x600`, `1366x768` y `1920x1080` con `scrollX = 0`, `0` errores de consola/página/red, cámaras 3D y respaldo 2D verificados.

## 5. Madurez Tecnológica (TRL 3) y Trabajo Pendiente

La evidencia verificada respalda **TRL 3 · Prueba de concepto verificada**. Para avanzar a TRL 4 faltan `mediciones.xlsx` original con licencia confirmada, tablas espectroscópicas completas ITU-R P.676-13 y el acta de prueba cruzada firmada por `E05` (`docs/ACTA_E05.md`).
