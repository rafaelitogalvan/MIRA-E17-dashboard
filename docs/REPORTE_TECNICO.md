# Reporte técnico preliminar · MIRA E17

## Pregunta Faro
¿Cómo podemos modelar y simular un radioenlace móvil de alta frecuencia para identificar en qué condiciones de movimiento, atmósfera y geometría se mantiene la sincronización y llega suficiente potencia al receptor?

## Modelo implementado
Tx fijo en (0,0); Rx en (vt,b). Distancia d(t)=√((vt)²+b²), en metros. Doppler f_D(t)=−(f_c/c)v²t/d(t), en Hz, con signo negativo cuando el receptor se aleja del origen para t positivo. FSPL=20log10(4πf_cd/c) dB. El balance incluye ganancias, pérdidas atmosféricas por distancia y obstáculo simplificado. La fase continua obedece dφ/dt=2πρf_D(t)−Ksinφ, integrada por RK4; ρ es la fracción Doppler residual supuesta. El umbral |2πΔf|≤K es válido como condición de equilibrio para Δf constante, y no se interpreta como prueba de enganche con entrada variable.

## Verificación ejecutada
Siete pruebas Python aprobadas: velocidad cero, monotonicidad de pérdida con distancia, efecto de lluvia, equilibrio Adler, comparación A=A, dominio físico y finitud. No se ejecutó MATLAB/Simulink. La validación experimental y la reproducción de una figura publicada siguen pendientes.

Se generaron seis escenarios en CSV. En la medición de cómputo local (20 ejecuciones de v1, Windows 10, Python 3.15.2), la mediana fue 11,47 ms y el percentil 95 fue 16,35 ms. A=A dio 0 rad. El contraste de pasos 0,001 y 0,0005 s dio una diferencia máxima de fase de 0,000564 rad. Estas cifras corresponden al escenario y equipo registrados en `results/metricas.json`; no miden error experimental. El motor rechaza pasos demasiado grandes para K.

## Evidencia y decisión
El motor calcula potencia y fase separadamente. No hay aún criterio operacional validado de sincronización dinámica ni prueba de utilidad con usuario. Por eso no se declara desempeño de servicio real. TRL 3 es una estimación preliminar basada en formulación, Atlas legado y pruebas iniciales; falta cerrar la verificación por dos vías para sostenerlo plenamente.

## Fuente de datos
El CSV de 23 puntos del legado sigue el respaldo sintético FSPL−3.02 dB. No se usa como evidencia experimental.

