# Reporte técnico preliminar · MIRA E17

## Pregunta Faro
¿Cómo podemos modelar y simular un radioenlace móvil de alta frecuencia para identificar en qué condiciones de movimiento, atmósfera y geometría se mantiene la sincronización y llega suficiente potencia al receptor?

## Modelo implementado
Tx fijo en (0,0); Rx en (vt,b). Distancia d(t)=√((vt)²+b²), en metros. Doppler f_D(t)=−(f_c/c)v²t/d(t), en Hz, con signo negativo cuando el receptor se aleja del origen para t positivo. FSPL=20log10(4πf_cd/c) dB. El balance incluye ganancias, pérdidas atmosféricas por distancia y obstáculo simplificado. La fase continua obedece dφ/dt=2πρf_D(t)−Ksinφ, integrada por RK4; ρ es la fracción Doppler residual supuesta. El umbral |2πΔf|≤K es válido como condición de equilibrio para Δf constante, y no se interpreta como prueba de enganche con entrada variable.

## Verificación ejecutada
Catorce pruebas Python cubren velocidad cero, monotonicidad de pérdida con distancia, efecto de lluvia, equilibrio Adler, comparación A=A, dominio físico, finitud, signo Doppler, control del paso numérico, servicio, registro dinámico de versiones y contraste analítico-numérico de Adler. Este último genera 19 puntos de la curva teórica de equilibrio estable para r entre −0,9 y 0,9, con error máximo 1,87×10⁻¹⁰ rad frente a RK4 (`p2_atlas/adler_reference.py`). Es reproducción de la ecuación, no digitalización de una figura publicada. El Dashboard consulta el motor Python por una API local. No se ejecutó MATLAB/Simulink. La validación experimental y la reproducción documental de una figura publicada siguen pendientes.

Se generaron seis escenarios en CSV. Se midieron 20 ejecuciones locales de v1; la mediana y el percentil 95 se registran en `results/metricas.json` y varían según la carga del equipo. A=A dio 0 rad. El contraste de pasos 0,001 y 0,0005 s dio una diferencia máxima de fase de 0,000564 rad. No se trata de error experimental. El motor rechaza pasos demasiado grandes para K.

## Evidencia y decisión
El motor calcula potencia y fase separadamente. El servicio exploratorio exige margen no negativo durante todo el horizonte; en el último 20 % exige cero deslizamientos de fase y |dφ/dt| ≤ 1 rad/s. Este criterio es una definición operacional provisional, no validada como comportamiento de un PLL real. No hay prueba de utilidad con usuario ni se declara desempeño de servicio real. TRL 3 es una estimación preliminar basada en formulación, Atlas legado y pruebas iniciales; falta cerrar la verificación por dos vías para sostenerlo plenamente.

## Fuente de datos
El CSV de 23 puntos del legado sigue el respaldo sintético FSPL−3.02 dB. No se usa como evidencia experimental.

