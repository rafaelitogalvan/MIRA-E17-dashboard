# Manual de Uso · MIRA Explorador (`E17 · v1.2.0`)

## 1. Requisitos e inicio rápido
- **Python 3.12+** (verificado en `3.15.2`) con `fastapi`, `uvicorn`, `pydantic` y `reportlab`.
- Desde la carpeta `MIRA_E17`:
  ```powershell
  python server.py
  ```
- Abra la URL local impresa en consola (por defecto `http://127.0.0.1:8765/`). La aplicación carga 100 % en local sin CDN.

## 2. Navegación por las 11 vistas independientes
1. **Inicio (`/inicio`):** Identidad MIRA, usuario, decisión, Pregunta Faro, versiones registradas, TRL, resumen operativo separado y acceso directo a escenarios.
2. **Radioenlace móvil (`/escena`):** Escena 3D interactiva (torre reticular + plato parabólico, **Avión 3D** o **Tren 3D**, lluvia animada, obstáculo 3D), controles de cámara (**Perspectiva**, **Superior**, **Lateral**), reproducción temporal, 3 tarjetas con minigráficas y respaldo automático a Vista 2D si WebGL no está disponible.
3. **Geometría y movilidad (`/geometria`):** Coordenadas `(x, y)`, distancia `d(t)`, velocidad radial `v_r(t)`, dirección (`Acercamiento` / `Mínima aproximación` / `Alejamiento`), Doppler `f_D(t)` y edición directa de `v`, `f_c`, `b` y obstáculo.
4. **Atmósfera y potencia (`/atmosfera`):** Presupuesto RF (`FSPL`, gases, lluvia, obstáculo), calculadora exacta **ITU-R P.838-3** (Tablas 1–4, 1–1000 GHz) con botón para aplicar `γ_R` al enlace, curvas por tasa de lluvia/frecuencia, descomposición de pérdidas y estado documentado de **ITU-R P.676-13**.
5. **Sincronización (`/sincronizacion`):** Ecuación auxiliar tipo Adler `dφ/dt = 2πΔf(t) − K sin φ`, fase continua vs envuelta, equilibrio instantáneo `φ_s`, estabilidad local `λ`, deslizamientos y distinción entre umbral constante y Doppler variable.
6. **Comparación (`/versiones`):** Selectores A/B dinámicos (`v0`, `v1`, `lit-Adler1946`), curvas superpuestas, diferencia máxima y referencia reproducible Adler (1946).
7. **Atlas (`/atlas`):** Galería `A01–A06` con ID, ecuación KaTeX, parámetros, figura, interpretación, versión, prueba vinculada y archivo legado `Simulink vs ode45`.
8. **Métricas (`/metricas`):** Error numérico (`A=A`), mediana y percentil 95 de 20 corridas, robustez `R` (13 casos) y botón **Recalcular 20 corridas**.
9. **Roadmap TRL (`/trl`):** Escalera TRL 1–3 verificada y dos hitos (TRL 4 y TRL 5) con fecha, criterio medible, riesgo y recursos.
10. **Laboratorio (`/laboratorio`):** Comparación simultánea de los 6 escenarios reproducibles con gráficas superpuestas de Margen y Fase y exportación CSV/JSON consolidada.
11. **Ciencia abierta y manual (`/ciencia-abierta`):** Créditos, bibliografía completa, licencias, declaración de uso de IA, comandos exactos, auditoría de Niigata y limitaciones del modelo. El botón superior **Demo Guiada** abre además el recorrido de sustentación (`/sustentacion`).

## 3. Comandos de verificación y regeneración
```powershell
python -m unittest discover -s tests -v
python results/generate.py
python p2_atlas/atlas.py
python docs/build_report.py
```
