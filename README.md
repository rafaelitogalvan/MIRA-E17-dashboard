# MIRA · E17 Sheyla

Pregunta Faro: ¿Cómo podemos modelar y simular un radioenlace móvil de alta frecuencia para identificar en qué condiciones de movimiento, atmósfera y geometría se mantiene la sincronización y llega suficiente potencia al receptor?

Ejecute `python server.py` desde esta carpeta y abra la URL local que imprime. El tablero consulta el motor Python para calcular trayectorias de fase y potencia; incluye v0 y v1, seis escenarios, animación, exportaciones CSV/JSON y evidencia P3. El caso ilustrativo es 300 GHz. No constituye validación con mediciones de Santa Marta.

Para regenerar métricas y seis escenarios: `python results/generate.py`. Para las pruebas: `python -m unittest discover -s tests -v`. Los CSV y JSON resultantes están en `results/`.

Para reproducir la curva teórica de Adler: `python p2_atlas/adler_reference.py`. El reporte PDF se genera con `python docs/build_report.py` (requiere `reportlab`) y también se entrega ya compilado en `docs/REPORTE_TECNICO_MIRA_E17.pdf`.

El registro de versiones vive en `p1_modelo/versions.py` y se consulta mediante `/api/versions`. La comparación v0/v1 reconoce que Doppler y fase son comunes; margen y potencia solo existen en v1.

`legado/` conserva sin modificaciones los archivos del Atlas v0.4. No se ejecutó MATLAB ni Simulink en este equipo.

## Procedencia y límites

El ZIP no incluye `mediciones.xlsx`. Cuando falta, `E17_maestro_300GHz.m` genera 23 puntos con `pl_meas = pl_fspl_ref - 3.02`. El CSV incluido reproduce ese patrón. Por ello, la cifra RMSE 3.02 dB y el ajuste con R²=1 no prueban validación experimental independiente. Recuperar el Excel original y su fuente antes de atribuir esos resultados a mediciones de Niigata.

Las pérdidas por gases y lluvia del prototipo son coeficientes ilustrativos tomados del script legado; no son una implementación completa de ITU-R P.676/P.838. El bloqueo se representa con un interruptor geométrico simplificado. El criterio de Adler es válido para desfase constante; con Doppler variable requiere integración dinámica.

## Estado P3

| Mínimo | Estado |
|---|---|
| Identidad y propósito | Implementado |
| Selector v0/v1 con entradas comunes | Implementado |
| Contraste publicado | Umbral analítico de Adler; falta reproducción documental del artículo |
| Error, cómputo, robustez, utilidad | Parcial; métricas experimentales pendientes |
| TRL y dos hitos | Borrador TRL 3, sujeto a revisión de evidencia |

## Próximas evidencias

1. Obtener `mediciones.xlsx` original y verificar procedencia.
2. Ejecutar MATLAB/Simulink en un entorno con licencia, guardar versión, comandos y salidas.
3. Completar la comparación funcional de v0/v1 y verificar cada lámina del Atlas por dos vías. Los tiempos de 20 ejecuciones por versión ya están en `results/metricas.json`; las tareas medidas son distintas.
4. Realizar prueba cruzada real con E05 y completar acta.


