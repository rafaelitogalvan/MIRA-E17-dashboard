# Reporte Técnico · MIRA E17 v1.0.0

## 1. Identidad, Propósito y Pregunta Faro

**Marca:** MIRA — Modelado e Ingeniería de Radioenlaces Avanzados (`MIRA Enlace v1.0.0`, tablero `MIRA Explorador v1.0.0`).
**Autoría:** Sheyla Castañeda Rubio (`E17`) · Tríada `T4` · Bina `E17 + E05` · Maestría en Ingeniería, M&S 2026-II, Universidad del Magdalena.
**Caso demostrativo:** `300 GHz` (alcance conceptual en bandas mmWave, sub-THz y THz sin extrapolación automática entre bandas).

**Pregunta Faro aprobada:**
¿Cómo podemos modelar y simular un radioenlace móvil de alta frecuencia para identificar en qué condiciones de movimiento, atmósfera y geometría se mantiene la sincronización y llega suficiente potencia al receptor?

## 2. Formulación Matemática (Fuente Única de Verdad en `p1_modelo/`)

El motor científico Python (`p1_modelo/core.py`) opera en unidades SI con separación estricta entre el estado de potencia y el estado de sincronización:

- **Geometría y Doppler:** Transmisor fijo en `(0, 0)` m y receptor móvil en `r(t) = [v*t, b]` m (`b > 0`). La distancia instantánea es `d(t) = sqrt((v*t)^2 + b^2)` y el desplazamiento Doppler geométrico es `f_D(t) = -(f_c / c) * (v^2 * t / d(t))` [Hz] (negativo cuando el receptor se aleja del punto de mínima aproximación para `t > 0`, nulo en `v = 0` o `t = 0`).
- **Balance de potencia (`v1`):** `L_FS(t) = 20*log10(4*pi*f_c*d(t)/c)`, `L_total(t) = L_FS + (gamma_g + gamma_r)*(d/1000) + L_obs(t) + L_otros`, `P_rx(t) = P_tx + G_tx + G_rx - L_total(t)` y margen `M(t) = P_rx(t) - S_rx`. El modo `geometric_segment` aplica intersección exacta de segmento 2D (algoritmo de Liang-Barsky) para activar y recuperar `L_obs` al entrar/salir de la sombra geométrica del obstáculo.
- **Lazo de fase auxiliar (Adler):** `dphi/dt = 2*pi*rho*f_D(t) - K*sin(phi)`, integrado con Runge-Kutta de orden 4 (`RK4`). El parámetro `rho` representa la fracción Doppler residual tras compensación gruesa. Se mantienen estrictamente separadas la fase continua `phi(t)` (deslizamientos acumulados) y la fase envuelta en `[-pi, pi)`. Para Doppler constante `|2*pi*Delta_f| <= K` define el equilibrio estático `phi_s = arcsin(r)`; cuando `Delta_f(t)` varía en el tiempo, el cumplimiento instantáneo del umbral estático no garantiza enganche dinámico.

## 3. Auditoría de Procedencia, Datos y Supuestos

1. **Datos experimentales (`mediciones.xlsx`):** El paquete legado no contenía `mediciones.xlsx`. El script `legado/matlab/E17_maestro_300GHz.m` genera 23 puntos de respaldo como `FSPL - 3,02 dB` (`R² = 1`). Por trazabilidad científica, esos puntos se documentan como respaldo sintético ilustrativo y no como mediciones independientes. La descarga HTTPS estricta del conjunto de Niigata (`https://radio.eng.niigata-u.ac.jp/datasets/sub-thz/`) falló por verificación de certificado TLS y tiempo de espera; no se desactivó TLS ni se redistribuyeron datos externos sin licencia confirmada. La validación experimental queda explícitamente **pendiente**.
2. **Atenuación atmosférica:** Las tasas `gamma_g` (`10,5 dB/km` por defecto a 300 GHz) y `gamma_r` son coeficientes ilustrativos configurables, no una implementación espectral completa de ITU-R P.676-13 ni de P.838-3.
3. **MATLAB / Simulink:** No hay instalación local de MATLAB/Simulink en `PATH`. Se preservó íntegra la carpeta `legado/` y se leyó el archivo archivado `legado/matlab/resultados/comparacion_simulink_ode45.csv` (MATLAB R2026b) en la lámina A06 del Atlas.

## 4. Verificación, Métricas Calculadas y Pruebas Ejecutadas

Todas las pruebas se ejecutaron después del último cambio funcional sobre el motor Python, el Atlas y el Dashboard compilado (`dashboard/dist/`):

- **Pruebas unitarias y API Python (`python -m unittest discover -s tests -v`):** `24/24` aprobadas en `4,592 s` (equilibrio y valor propio de Adler, velocidad cero y signo Doppler, monotonicidad con distancia y lluvia, `A=A < 1e-12`, registro dinámico de versión temporal, convergencia de paso monótona, tres condiciones iniciales, barrido ida/vuelta sin histéresis, bloqueo geométrico con pérdida y recuperación, 6 escenarios diferenciados y endpoints HTTP GET/POST con manejo de error 400).
- **Atlas Dinámico P2 (`python p2_atlas/atlas.py`):** Láminas `A01–A06` regeneradas; error máximo de deriva en `A01 = 1,1005e-02`, histéresis máxima en `|r| < 0,95 = 2,6432e-12 rad`, refinamiento de paso `h vs h/2` en `A05 = 5,6423e-04 rad`.
- **Reproducción publicada Adler (1946):** `19` puntos en `r en [-0,9; 0,9]` con error máximo analítico vs RK4 de `1,872e-10 rad` (`p2_atlas/adler_reference.py`).
- **Tiempos (20 ejecuciones locales, `results/generate.py`):** `v0` (21 soluciones analíticas) `t50 = 0,009 ms`, `t95 = 0,017 ms`; `v1` (1001 pasos RK4 + potencia) `t50 = 7,39 ms`, `t95 = 9,00 ms`. Robustez `R = 1,00 (13/13)` bajo umbral `0,90`.
- **Frontend y Playwright (`vitest` + Chromium headless):** `tsc --noEmit` (0 errores), `Vitest 2/2`, compilación Vite sin CDN. Auditoría visual en `800x600`, `1366x768` y `1920x1080` con `scrollX = 0`, `0` errores de consola/página/red, vista 2D/3D activa, animación temporal, escenarios y comparador A=A verificados.

## 5. Madurez Tecnológica (TRL 3) y Trabajo Pendiente

La evidencia verificada respalda **TRL 3 · Prueba de concepto verificada**. No se promueve a TRL 4 porque faltan datos experimentales trazables (`mediciones.xlsx` con licencia y procedencia confirmadas), implementación completa de tablas ITU-R P.676/P.838, prueba cruzada firmada con `E05` (`docs/ACTA_E05.md` en blanco) y evaluación de utilidad con usuario real.
