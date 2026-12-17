# Manual de Uso · MIRA Explorador (`E17`)

## 1. Requisitos e inicio rápido
- **Python 3.12+** (probado en Python 3.15.2) con `fastapi`, `uvicorn`, `pydantic` y `reportlab`.
- Desde la carpeta `MIRA_E17`:
  ```powershell
  python server.py
  ```
- El servidor imprime la URL local (por defecto `http://127.0.0.1:8765/`). Ábrala en Chrome o Edge sin necesidad de conexión a internet ni CDN.

## 2. Navegación por vistas independientes
1. **Escena 2D / 3D (`/escena`):** muestra la Pregunta Faro, tarjeta de identidad, escena geométrica 2D en metros (`Tx` fijo en `(0,0)`, `Rx` móvil en `[vt, b]`, obstáculo físico cuando está activo), retícula polar de fase Adler (*Cocuyo*) y conmutador a **Vista 3D Geométrica** (no calcula campos EM).
2. **Análisis Temporal (`/temporal`):** tres gráficas Plotly sincronizadas con el cursor temporal `t`: cinemática y Doppler, fase continua frente a fase envuelta `[-π, π)`, y balance de potencia/margen (`v1`). Al hacer clic en cualquier punto de una gráfica se sincroniza el reloj inferior.
3. **Atlas Dinámico (`/atlas`):** láminas regenerables `A01–A06` calculadas en Python (deriva vs analítica, barridos ida/vuelta, cuello de botella + 3 CI, plano paramétrico `(Δf, K)`, bloqueo geométrico 2D, tres regímenes y archivo legado `Simulink vs ode45`).
4. **Versiones A/B (`/versiones`):** registro único `M0` (`v0`, `v1`, `lit-Adler1946`) con superposición bajo entradas idénticas, diferencias numéricas y ecuaciones en KaTeX.
5. **Literatura y Datos (`/literatura`):** cita APA 7 verificada de Adler (1946) con DOI, curva de reproducción (`error < 1e-8 rad`), tabla de equivalencias, estado de ITU-R P.676/P.838 y auditoría del respaldo sintético de Niigata.
6. **Métricas y Robustez (`/metricas`):** tabla y barras de error (`A=A`), tiempos (`t50`, `t95` de 20 corridas), robustez (`R` sobre 13 casos) y botón **Recalcular 20 corridas**.
7. **TRL y Ciencia Abierta (`/trl`):** escalera TRL con enlaces a evidencia real, dos hitos futuros (TRL 4 y TRL 5), licencias, créditos y declaración de uso de IA.
8. **Modo Sustentación (`/sustentacion`):** recorrido guiado por los 6 escenarios preparados (pregunta, parámetros, resultado esperado y límite). Al salir se restauran automáticamente los parámetros previos del usuario.

## 3. Controles, escenarios y exportaciones
- En el panel derecho (**Parámetros**) seleccione uno de los 6 escenarios reproducibles (`Nominal`, `Alta movilidad`, `Potencia insuficiente`, `Bloqueo geométrico`, `Lluvia intensa supuesta`, `Pérdida del umbral estático`) o ajuste parámetros individuales respetando su dominio y unidades SI.
- Pulse **Simular ahora** o mueva un deslizador para recalcular en el motor Python (`p1_modelo/core.py`). Use **Restaurar** para volver al caso nominal.
- Use el bloque **Guardar / Cargar Escenario** para almacenar configuraciones locales o importar un archivo `.json`.
- En la barra superior, **CSV** y **JSON** descargan los resultados completos del escenario activo; cada figura permite descargar **PNG** o **SVG**.
- En la barra inferior, **Reproducir / Pausar**, velocidad (`0.5×`, `1×`, `2×`) y deslizador de tiempo recorren el horizonte simulado.

## 4. Comandos de verificación y regeneración
```powershell
python -m unittest discover -s tests -v
python results/generate.py
python p2_atlas/atlas.py
python docs/build_report.py
```
