# MIRA · Modelado e Ingeniería de Radioenlaces Avanzados (`E17 · v1.2.0`)

**Pregunta Faro aprobada:**
¿Cómo podemos modelar y simular un radioenlace móvil de alta frecuencia para identificar en qué condiciones de movimiento, atmósfera y geometría se mantiene la sincronización y llega suficiente potencia al receptor?

Estación científica de modelado, simulación y evaluación de madurez tecnológica (TRL) desarrollada para el caso **E17** (Sheyla Castañeda Rubio, Maestría en Ingeniería — M&S 2026-II, Universidad del Magdalena). Caso demostrativo a **300 GHz**, extensible a bandas **mmWave, sub-THz y THz** con rangos de validez declarados. Se preserva una copia recuperable de la versión anterior en la rama Git `backup/v1.1.0` y el material original intacto en `legado/`.

![Radioenlace móvil 3D bajo lluvia en MIRA](docs/figuras/escena_3d.png)

## Inicio rápido

Requisitos: Python `3.12+` (`fastapi`, `uvicorn`, `pydantic`, `reportlab`). Desde la raíz `MIRA_E17`:

```powershell
python server.py
```

El servidor imprime la URL local (por defecto `http://127.0.0.1:8765/`). El frontend viene compilado en `dashboard/dist/` con fuentes KaTeX, Plotly y Three.js empacados **100 % locales sin CDN**.

## Las 11 vistas de MIRA Explorador (`#491E34 / #BF4C24 / #F8F1E7 / #A66B83 / #292229`)

1. **Inicio (`/inicio`):** Identidad MIRA, usuario, decisión, Pregunta Faro, versiones, TRL, resumen operativo y acceso rápido a escenarios.
2. **Radioenlace móvil (`/escena`):** Torre reticular 3D con plato parabólico + **Avión 3D / Tren 3D**, lluvia animada, obstáculo 3D, cámaras (**Perspectiva**, **Superior**, **Lateral**), línea temporal, tarjetas con minigráficas y respaldo automático a **Vista 2D** si WebGL no está disponible.
3. **Geometría y movilidad (`/geometria`):** Coordenadas `(x, y)`, distancia `d(t)`, velocidad radial `v_r(t)`, dirección, Doppler y edición directa de `v`, `f_c`, `b` y obstáculo.
4. **Atmósfera y potencia (`/atmosfera`):** Presupuesto RF, contribuciones de pérdida y cálculo exacto **ITU-R P.838-3** (Tablas 1–4, 1–1000 GHz) más estado documentado de **ITU-R P.676-13**.
5. **Sincronización (`/sincronizacion`):** Ecuación tipo Adler, fase continua vs envuelta, equilibrio `φ_s`, estabilidad local `λ`, deslizamientos y distinción estática vs dinámica.
6. **Comparación (`/versiones`):** Selectores A/B (`v0`, `v1`, `lit-Adler1946`), curvas superpuestas, diferencias y referencia reproducible Adler (1946).
7. **Atlas (`/atlas`):** Galería `A01–A06` con ID, ecuación KaTeX, parámetros, interpretación, versión, prueba vinculada y contraste archivado MATLAB/Simulink R2026b.
8. **Métricas (`/metricas`):** Error numérico (`A=A = 0,0 rad`), mediana y P95 de 20 corridas, robustez (`R = 1,00`) y utilidad.
9. **Roadmap TRL (`/trl`):** Escalera TRL 1–3 verificada e hitos TRL 4 y TRL 5 con fecha, criterio, riesgo y recursos.
10. **Laboratorio (`/laboratorio`):** Comparación simultánea de los 6 escenarios con superposición de Margen `M(t)` y Fase `φ(t)` + exportación CSV/JSON.
11. **Ciencia abierta y manual (`/ciencia-abierta`):** Créditos, bibliografía, licencias, uso de IA, comandos exactos, auditoría de Niigata y limitaciones (y **Demo Guiada** en `/sustentacion`).

## Verificación y entregables

```powershell
python -m unittest discover -s tests -v
python p2_atlas/atlas.py
python results/generate.py
python docs/build_report.py
```

- **Pruebas Python/API (`tests/test_core.py`, `tests/test_api_and_atlas.py`):** `27/27` aprobadas (`Ran 27 tests in 5.179s OK`).
- **Frontend y Playwright:** `Vitest 2/2`, `tsc --noEmit` (`0` errores) y auditoría Chromium en `800×600`, `1366×768` y `1920×1080` con `0` errores y `scrollX = 0`.
- **Reportes y guías:** [Reporte PDF](docs/REPORTE_TECNICO_MIRA_E17.pdf) · [Manual](docs/MANUAL.md) · [Design System](docs/DESIGN_SYSTEM.md) · [Tarjeta de Identidad](docs/TARJETA_IDENTIDAD.md) · [Acta E05 en blanco](docs/ACTA_E05.md) · [Auditoría](AUDITORIA_MIRA.md) · [Bitácora](BITACORA.md) · [Changelog](CHANGELOG.md).
