# Guion Pitch 20×20 — SHARK TANK PROTOPIA (E17 · Sheyla Castañeda Rubio)

- **Duración total del pitch:** 6 minutos 40 segundos (`20 láminas × 20 s` exactos)
- **Bloque completo (10 min):** `6:40` Pitch + `1:30` Ruleta de 2 Sharks (`40 s` c/u) + `1:00` Ángeles/Demonios (`30 s` c/u) + `0:30` Cierre de trato
- **Turno asignado:** **Turno 4 · Tanque A · 08:38–08:48** (sábado 19 de diciembre de 2026) · Tríada **T4** (Ángel ★ con `E11 Diego Oñate`, `E02 Camilo Ardila`; Vocero Ángel: `E08`, Vocero Demonio: `E09`)
- **Tus 2 vocerías previas (30 s c/u):** Turno 1 (`08:08`, **Vocero Demonio** a `E05 Geraldine Pomares`) y Turno 2 (`08:18`, **Vocero Ángel** a `E08 Laudys Gutiérrez`)
- **Paquete:** `MIRA v2.0.0` (`MIRA Enlace v1.0.0` + `MIRA Explorador v2.0.0` · `27/27` pruebas Python + `2/2` Vitest + Niigata 154/300 GHz real + `ITU-R P.838-3`)
- **Pedido oficial:** **75 HMP por el 15 % de mi Roadmap** (`5,0 HMP / 1 %`, justificado en TRL 3 verificado con validación externa parcial de Niigata hacia TRL 4 certificado y TRL 5)

---

## Parte I · Las 20 láminas (Pecha-Kucha 20×20 · ~48–52 palabras / 18 s c/u)

### L01 (0:00–0:20) · Gancho: a 300 GHz el enlace puede fallar aunque sobre potencia
- **Shark objetivo:** Shark Faro *(Planificador de red regional 6G)*
- **Visual:** Portada oficial de MIRA con vehículo móvil en vía costera bajo lluvia y haz sub-THz desde torre en azotea (`image1.png`)
- **Guion hablado (49 pal.):**
  «Imaginen un enlace 6G a trescientos gigahercios hablando en plena lluvia con un tren o un avión rápido. Cada onda mide apenas un milímetro. Si solo calculan si llega señal fuerte, pueden diseñar un enlace con potencia de sobra que igual se desconecte porque la velocidad rompe el sincronismo.»
- *Tip para Sheyla:* Arranca mirando al público. Haz una pausa breve antes de «porque la velocidad rompe el sincronismo».

### L02 (0:20–0:40) · Pregunta Faro aprobada, métricas operativas y contraste E18
- **Shark objetivo:** Shark Faro
- **Visual:** Pregunta Faro aprobada intacta + métricas operativas (`K` y `b`) + usuario que decide + contraste explícito con caso primo E18 (`HORIZON` 26 GHz fijo)
- **Guion hablado (52 pal.):**
  «Nuestra Pregunta Faro es cómo modelar un radioenlace móvil de alta frecuencia para saber bajo qué movimiento, atmósfera y geometría se sostiene la sincronización y llega potencia suficiente. Operacionalizamos la decisión con ganancia de lazo K y distancia b para el planificador 6G, contrastando frente al enlace fijo E18.»
- *Tip para Sheyla:* Señala claramente las dos perillas (`K` y `b`) y menciona el contraste con `E18 HORIZON`.

### L03 (0:40–1:00) · El pedido al Council: 75 HMP por el 15 % del Roadmap
- **Shark objetivo:** Shark Capital *(Operador de telecomunicaciones con fondo 6G)*
- **Visual:** **75 HMP por el 15 % del Roadmap** (`5,0 HMP / 1 %`) + evidencia (`27/27` Python, `2/2` Vitest, `P.838-3`, `Adler 1,87×10⁻¹⁰ rad`, `Niigata 154/300 GHz`) + destino de horas
- **Guion hablado (50 pal.):**
  «Pido setenta y cinco Horas-Mentor PROTOPIA por el quince por ciento de mi Roadmap, cinco horas por punto. Respaldamos este valor con veintisiete pruebas Python en verde, lluvia exacta ITU-R P.838-3, verificación Adler y datos reales de Niigata. Destinaremos sesenta horas a gases espectrales, acta E05 y acople con receptor.»

### L04 (1:00–1:20) · Submodelo de geometría móvil y Doppler (`core.py`)
- **Shark objetivo:** Shark Axioma *(Ingeniera de propagación sub-THz y 6G)*
- **Visual:** Diagrama geométrico limpio `Tx = (0,0)`, `Rx(t) = (v·t, b)` con `Acercamiento / CPA / Alejamiento` + ecuaciones `d(t)`, `v_r(t)`, `f_D(t)` y bloqueo 2D Liang-Barsky
- **Guion hablado (51 pal.):**
  «En `p1_modelo/core.py` modelamos una antena fija en el origen y un móvil viajando a distancia lateral mínima b. Esa geometría define la distancia instantánea d(t), la velocidad radial v_r y el desplazamiento Doppler exacto f_D. Además evaluamos si algún edificio corta la línea recta usando intersección geométrica Liang-Barsky.»

### L05 (1:20–1:40) · Balance RF e ITU-R P.838-3 exacto vs gases P.676-13
- **Shark objetivo:** Shark Axioma
- **Visual:** Presupuesto `M = P_rx − S_rx`, fórmula `L_tot` + captura `05-atmosfera-p838.png` (`k = 1,6286`, `α = 0,6296`, `γ_R = 12,360 dB/km` a `25 mm/h`, `300 GHz`)
- **Guion hablado (50 pal.):**
  «Sumamos espacio libre, lluvia, gases y bloqueo para obtener el margen en decibelios. La atenuación por lluvia sigue exactamente las cuatro tablas de ITU-R P.838-3 de uno a mil gigahercios, dando doce coma treinta y seis decibelios por kilómetro a veinticinco milímetros hora; los gases quedan configurables sin inventar líneas.»

### L06 (1:40–2:00) · Sincronización de fase: ecuación de Adler y bifurcación SNIC
- **Shark objetivo:** Shark Axioma y Shark Épsilon
- **Visual:** Ecuación `dφ/dt = 2π·ρ·f_D(t) − K·sin(φ)`, equilibrio `φ_s = arcsin(r)`, valor propio `λ`, umbral `|r| = 1` (`K_c = 616,5 rad/s` al 1 %) + captura `07-sincronizacion.png`
- **Guion hablado (51 pal.):**
  «Para la fase usamos la ecuación diferencial de Adler integrada con Runge-Kutta cuatro bajo guardia `K·h ≤ 0,2`. Mientras el empuje Doppler normalizado `r` sea menor que uno, existe un nodo estable de enganche. En `|r| = 1` ocurre la bifurcación silla-nodo sobre el círculo y aparecen saltos de fase.»

### L07 (2:00–2:20) · Supuestos críticos S1–S4 y evolución `v0.4 → v1 → v2 → v3`
- **Shark objetivo:** Shark Axioma
- **Visual:** Línea `v0.4 (MATLAB) → v1 (Python SI + P.838-3) → v2.0.0 (actual: Studio 3D + Niigata real) → v3 (TRL 4–5)` + tabla breve S1–S4
- **Guion hablado (52 pal.):**
  «En nuestro Roadmap evolutivo, `v0.4` validó la semilla MATLAB; `v1` unificó unidades SI con lluvia normativa; y `v2.0.0` integró mediciones reales de Niigata. Declaramos cuatro supuestos críticos, siendo el más frágil que `K` no depende aún de la relación señal a ruido, corrección programada para nuestra versión tres.»

### L08 (2:20–2:40) · Atlas `A01–A02`: bifurcación SNIC y cuello de botella
- **Shark objetivo:** Shark Épsilon *(Especialista en PLL y SNIC)*
- **Visual:** Embeddings vectoriales reales `A01_deriva_adler.svg` (curva analítica vs RK4 + ida/vuelta) y `A02_convergencia_3ci.svg` (cuello de botella en `r = 0,98` y 3 CI)
- **Guion hablado (51 pal.):**
  «En las láminas A01 y A02 del Atlas separamos el régimen enganchado de la deriva más allá de `|r| = 1`. Justo antes del borde, en `r = 0,98`, mostramos la relajación lenta tipo cuello de botella, y comprobamos que tres condiciones iniciales distintas convergen al mismo equilibrio sin histéresis artificial.»

### L09 (2:40–3:00) · Verificación ×2 analítica-numérica y contraste Simulink
- **Shark objetivo:** Shark Épsilon
- **Visual:** Tarjetas métricas (`1,87 × 10⁻¹⁰ rad` vs Adler 1946, `5,64 × 10⁻⁴ rad` paso `h → h/2`, ida/vuelta `2,64 × 10⁻¹² rad`, `A = A = 0,0`, guardia `K·h ≤ 0,2`, `5 × 10⁻¹⁰ rad` Simulink archivado)
- **Guion hablado (50 pal.):**
  «Demostramos que el umbral no es artefacto numérico reproduciendo los diecinueve puntos analíticos de Adler con error de `1,87 × 10⁻¹⁰` radianes. Al refinar el paso a la mitad varía `5,64 × 10⁻⁴` radianes, el barrido ida y vuelta coincide a `10⁻¹²`, y la guardia `K·h ≤ 0,2` bloquea inestabilidades.»

### L10 (3:00–3:20) · Atlas `A04–A05`: fase continua, envuelta y bloqueo 2D
- **Shark objetivo:** Shark Épsilon
- **Visual:** Embeddings vectoriales reales `A05_regimenes.svg` (3 regímenes `r = 0,50; 0,98; 1,20` en fase continua) y `A04_bloqueo_geometrico.svg` (contacto Liang-Barsky)
- **Guion hablado (50 pal.):**
  «La lámina A05 contrasta en el tiempo tres regímenes dinámicos reales: enganche rápido en `r = 0,50`, relajación lenta en `r = 0,98` y deriva continua en `r = 1,20`, donde cada salto de `2π` envuelto marca un deslizamiento. Junto a A04 separamos visualmente pérdida geométrica de pérdida por fase.»

### L11 (3:20–3:40) · Seis escenarios reproducibles: potencia no garantiza sincronismo
- **Shark objetivo:** Shark Épsilon y Shark Capital
- **Visual:** Comparativa clara de los 6 escenarios de `escenarios.json`: énfasis en `Nominal (+26,94 dB / 0 slips)` vs `Alta movilidad (+26,69 dB / 272 slips)` vs `Potencia insuficiente (−23,06 dB / 0 slips)` vs `Umbral estático (+26,89 dB / 56 slips)`
- **Guion hablado (51 pal.):**
  «Los seis escenarios prueban nuestra tesis. En el escenario Nominal sostenemos `+26,94` decibelios y cero saltos. Al subir la velocidad a doce metros por segundo en Alta movilidad, el enlace aún conserva `+26,69` decibelios de margen pero sufre doscientos setenta y dos deslizamientos por Doppler. Potencia no equivale a fase.»

### L12 (3:40–4:00) · Software vivo: `MIRA Explorador v2.0.0` (visor 3D radial)
- **Shark objetivo:** Shark Capital
- **Visual:** Captura real `02-escena-avion-radial.png` + miniatura `03-escena-tren-radial.png` (`Avión` y `Tren` acercándose/alejándose radialmente, Fresnel 100 %/60 %, callout en vivo, 12 vistas)
- **Guion hablado (51 pal.):**
  «Todo corre en `MIRA Explorador v2.0.0`, una estación web real en React, Three.js y FastAPI desplegada en Render y en local sin dependencias externas. Incluye doce vistas, modelos tridimensionales de avión y tren en trayectoria radial acercándose y alejándose de la torre, respaldo automático 2D y exportación CSV, JSON y SVG.»

### L13 (4:00–4:20) · Comparación de versiones (`v0`, `v1`, `Adler`) y Atlas en vivo
- **Shark objetivo:** Shark Capital y Shark Axioma
- **Visual:** Captura real `06-atlas-mira.png` + esquema selector A/B (`v0` solo fase vs `v1` integrado fase + potencia vs `lit-Adler1946`)
- **Guion hablado (48 pal.):**
  «El Studio permite comparar versión cero solo de sincronización contra versión uno acoplada y la referencia clásica de Adler con error cero en prueba identidad `A = A`. Así el ingeniero ve de inmediato cuándo el cuello de botella cambia de potencia a fase al modificar lluvia, distancia o ganancia.»

### L14 (4:20–4:40) · Contraste experimental real: Universidad de Niigata (154 / 300 GHz)
- **Shark objetivo:** Shark Capital y Shark Épsilon
- **Visual:** Captura real `04-niigata-300ghz.png` + tabla resumida real (`300 GHz LoS 23/23: RMSE 3,12 dB vs FSPL, sesgo −3,02 dB, FI 1,91 dB`; `300 GHz NLoS 6/7: RMSE 12,51 dB`; `154 GHz LoS/NLoS`)
- **Guion hablado (52 pal.):**
  «Eliminamos los puntos sintéticos del script legado e integramos el conjunto experimental oficial de Niigata a ciento cincuenta y cuatro y trescientos gigahercios. En línea de vista logramos RMSE de `3,12` decibelios frente a FSPL y explicamos físicamente el sesgo negativo de tres decibelios como efecto guía en cañón urbano.»

### L15 (4:40–5:00) · Métricas auditadas y escalera TRL honesta (`TRL 3 → 4 → 5`)
- **Shark objetivo:** Shark Capital
- **Visual:** Escalera TRL destacando **TRL 3 certificado** (puente parcial en laboratorio Niigata) + métricas reales `results/metricas.json` (`0,0045 ms` `v0`, `4,80 ms` `v1`, `R = 1,00` en 13/13) + los 2 hitos (`P.676-13 + ACTA_E05` → TRL 4 completo; campo local → TRL 5)
- **Guion hablado (51 pal.):**
  «Reportamos nuestras métricas verificadas: `4,8` milisegundos por simulación RK4 y robustez `R = 1,00` en los trece casos de prueba. Declaramos con rigor TRL tres certificado con contraste Niigata hacia TRL cuatro pleno: para certificar cuatro necesitamos las tablas espectrales de gases y el acta cruzada con nuestro par E05.»

### L16 (5:00–5:20) · Figura publicable y portafolio de ciencia abierta
- **Shark objetivo:** Shark Ágora *(Editor de revista de antenas y propagación)*
- **Visual:** Propuesta de figura dual (*Relajación lenta `r=0,98` + mapa potencia vs slips en escenarios*) + `IEEE COLCOM`, plan IMRyD para *IEEE Access*, repositorio MIT `MIRA-E17-dashboard`, `CITATION.cff` y `.zenodo.json` listos
- **Guion hablado (50 pal.):**
  «Nuestra figura publicable reúne la relajación lenta en el cuello de botella `r = 0,98` con la frontera de veintisiete ochenta saltos frente a margen en escenarios, dirigida a `IEEE COLCOM` y un artículo en `IEEE Access`. Todo el código está abierto bajo licencia MIT con `CITATION.cff` y depósito Zenodo.»

### L17 (5:20–5:40) · Bitácora explícita de IA y soberanía cognitiva (cierra Discrepancia #2)
- **Shark objetivo:** Shark Ágora y Host *(Prueba de autoría MC-26)*
- **Visual:** Dos columnas verificadas (`Qué heredé y qué auditó/corregí Sheyla` vs `Qué delegué a IA`): legado MATLAB `v0.4` → Python SI (`27/27`), sustitución de 23 pts sintéticos por Niigata real, eliminación de modo oscuro y arreglo de desplazamiento radial avión/tren
- **Guion hablado (50 pal.):**
  «Documentamos qué delegamos a la IA y qué auditamos nosotros. Delegué el entorno React, los modelos 3D radiales y la lectura del archivo Excel. Yo definí los límites físicos, sustituí los veintitrés puntos sintéticos heredados por datos reales de Niigata, eliminé fallos visuales y blindé la estabilidad RK4.»

### L18 (5:40–6:00) · Tres límites honestos y cómo probarlos (anticipar Demonios)
- **Shark objetivo:** Shark Épsilon y Tríadas Demonio
- **Visual:** Matriz de 3 límites explícitos (`K` constante desacoplado de SNR, `γ_g = 10,5 dB/km` ilustrativo sin P.676-13 espectral, bloqueo 2D sin Fresnel/multitrayecto + `ACTA_E05.md` pendiente)
- **Guion hablado (51 pal.):**
  «Antes de los demonios, tres límites honestos del alcance actual. Primero, la ganancia `K` de Adler es constante y no depende todavía de la relación señal a ruido. Segundo, el término gaseoso `10,5 dB/km` es ilustrativo pendiente de P.676-13. Tercero, el bloqueo 2D aún no incluye difracción Fresnel.»

### L19 (6:00–6:20) · Qué gana cada Shark si invierte en MIRA
- **Shark objetivo:** Todos los 5 Sharks
- **Visual:** 5 tarjetas dedicadas con los perfiles de la tarjeta E17 (`Axioma`, `Épsilon`, `Capital`, `Ágora`, `Faro`)
- **Guion hablado (49 pal.):**
  «Axioma recibe una arquitectura física limpia con ITU-R P.838-3 exacto lista para acoplar P.676-13. Épsilon recibe veintisiete pruebas, Adler verificado a `10⁻¹⁰` radianes y guardia RK4. Capital recibe un simulador web operativo 3D. Ágora recibe repositorio abierto y artículo encaminado. Faro recibe decisiones claras sobre `K` y `b`.»

### L20 (6:20–6:40) · Cierre y decisión que solicito
- **Shark objetivo:** Shark Faro y todo el Council
- **Visual:** **75 HMP por el 15 % del Roadmap · TRL 3/4 → TRL 5** + URL `mira-e17-studio.onrender.com` + GitHub `MIRA-E17-dashboard`
- **Guion hablado (48 pal.):**
  «En trescientos gigahercios, tener potencia suficiente no basta si el receptor pierde el compás. Con MIRA el planificador 6G ya puede explorar distancia, lluvia y ganancia de lazo antes de desplegar equipo en campo. Pido setenta y cinco HMP por el quince por ciento de mi Roadmap. ¿Quién entra?»

---

## Parte II · Preguntas afiladas de los 5 Sharks (tarjeta E17 · respuestas de ≤ 40 s)

1. **Shark Axioma** *(Ingeniera de propagación sub-THz y 6G — «¿Qué supuesto de tu modelo, si resulta falso, lo derrumba? ¿Qué versión `v1→v2→v3` lo corrige y qué cambia en las ecuaciones?»)*
   «El supuesto más sensible es considerar constante la ganancia de enganche `K` independientemente del margen de potencia y la relación señal a ruido `SNR`, lo cual permite que en escenarios de baja potencia `M = −23 dB` la ecuación matemática siga enganchada con cero saltos. En nuestra versión `v3` acoplamos `K_ef = K(SNR)` y completamos las cuarenta y cuatro líneas de oxígeno y treinta y cinco de vapor de agua de ITU-R P.676-13 en reemplazo del coeficiente ilustrativo `10,5 dB/km`.»

2. **Shark Épsilon** *(Especialista en PLL y SNIC — «Muéstrame que “Silla-nodo sobre el círculo (SNIC): pérdida de enganche” no es un artefacto numérico: ¿coinciden la vía analítica y la numérica, con qué error y paso?»)*
   «Lo comprobamos por tres vías reproducibles en `tests/test_core.py` y `results/metricas.json`. Primero, reproducimos los diecinueve puntos analíticos de Adler (1946) con error máximo de `1,87 × 10⁻¹⁰` radianes. Segundo, comparamos nuestro integrador RK4 entre paso `0,001 s` y `0,0005 s` obteniendo una diferencia máxima de `5,64 × 10⁻⁴` radianes, además de forzar por código la guardia `K·step_s ≤ 0,2`. Tercero, el barrido ida y vuelta en `r ∈ [−1,4; 1,4]` coincide con `2,64 × 10⁻¹²` radianes sin histéresis numérica.»

3. **Shark Capital** *(Operador 6G — «Tu dashboard promete “Ganancia de lazo y distancia máxima que aseguran servicio a 300 GHz bajo lluvia”. ¿En qué TRL está hoy, qué métrica lo prueba y qué hito lo sube antes del 22 de diciembre?»)*
   «Hoy declaramos honestamente **TRL 3 verificado** con puente experimental parcial: `27/27` pruebas unitarias aprobadas, latencia de `4,80 ms` para mil muestras RK4, robustez `R = 1,00` en trece casos y validación externa real con los datos de Niigata a 154 y 300 GHz (`RMSE = 3,12 dB` en LoS). Antes del veintidós de diciembre podemos cerrar **TRL 4 certificado** ejecutando el acta de verificación cruzada `ACTA_E05.md` con nuestra bina e implementando las curvas de gases P.676-13 sobre el conjunto de Niigata.»

4. **Shark Ágora** *(Editor de antenas y propagación — «¿Cuál es tu figura publicable, en qué revista/evento la defiendes y dónde están código y datos abiertos (licencia, DOI)? Piensa en “Relajación lenta cerca del umbral”.»)*
   «Nuestra figura publicable principal combina la lámina `A02` —donde se observa el cuello de botella y relajación lenta justo debajo de `|r| = 1`— con la comparación multi-escenario que demuestra cuándo el límite pasa de potencia a deslizamientos de fase en 300 GHz. La defendemos en resumen para `IEEE COLCOM` y artículo IMRyD hacia `IEEE Access`. Todo el software está público en GitHub (`MIRA-E17-dashboard`) bajo licencia MIT con `CITATION.cff`, metadatos `.zenodo.json` listos para acuñar el DOI tras la entrega final y atribución explícita al dataset `arXiv:2509.10752` de Niigata.»

5. **Shark Faro** *(Planificador regional 6G — «Con lo que tienes hoy, ¿qué decisión me recomiendas, qué riesgo asumo si te equivocas y cómo me lo explicas sin ecuaciones?»)*
   «Imagina escuchar la sirena de una ambulancia pasando frente a ti bajo un aguacero: si el viento y la lluvia tapan el sonido pierdes volumen, pero si el carro pasa demasiado rápido pierdes el ritmo de la melodía. Con MIRA hoy te recomiendo comprobar por separado cuánta ganancia `K` necesita tu receptor frente a la velocidad del móvil y a qué distancia `b` la lluvia tumba la señal antes de comprar hardware. El riesgo si me equivoco es que bajo baja señal real el receptor pierde sincronismo antes de lo previsto; por eso pedimos acoplar ruido y validar en campo.»

---

## Parte III · Tus 2 Vocerías obligatorias ANTES de tu turno (30 s c/u) + Demonios

- **Vocero Demonio — Turno 1 (Tanque A · 08:08 · E05 Geraldine Pomares):**
  *«Como demonio, duro con la idea y suave con la persona: en lluvia extrema de Barranquilla, usar las superficies de conmutación `M = c` y `M + h = c` con contraste térmico antecedente funciona bien en régimen histórico estacionario, pero la urbanización acelerada cambia la escorrentía y la isla de calor año a año. ¿Qué análisis de sobreajuste y validación temporal fuera de muestra demuestra que tu ley probabilística de extremos no degrada su RMSE bajo eventos recientes no estacionarios?»*
- **Vocero Ángel — Turno 2 (Tanque A · 08:18 · E08 Laudys Gutiérrez):**
  *«Como ángel, destaco con evidencia concreta la claridad del Atlas de Laudys sobre la silla-nodo con histéresis en episodios de PM10 por polvo sahariano en Santa Marta, separando el umbral de activación de la regla de sostenimiento para DADSMA y CORPAMAG. Su mayor oportunidad para escalar hacia TRL 5 es acoplar en el Dashboard pronósticos reales de aerosoles de 48 horas para anticipar activación temprana sin falsas alarmas.»*
- **3 respuestas rápidas si te atacan Demonios tras tu pitch (≤ 30 s):**
  1. *¿Por qué Niigata LoS tiene menor pérdida que FSPL (`−3,02 dB`)?* «No es un error de signo: el propio artículo `arXiv:2509.10752` reporta ese efecto físico en cañón urbano estrecho (`20–25 m`), donde reflexiones especulares en fachadas suman potencia al rayo directo como guía de ondas; además excluimos `Rx26` (`PL = Inf`) igual que los autores.»
  2. *En el escenario 3 (`−23 dB`) marca 0 saltos, ¿eso es físicamente real?* «No; por transparencia declaramos explícitamente en `escenarios.json` y *Ciencia abierta* que `K` aún no acopla la relación señal-ruido. Ese escenario existe para aislar el fallo puro de presupuesto RF respecto al fallo puro de fase.»
  3. *¿Por qué `mira.test.ts` tenía 11 vistas antes?* «Lo actualizamos hoy a 12 vistas al incorporar la pestaña experimental `Niigata 300 GHz y Adler`, pasando `27/27` pruebas Python y `2/2` Vitest en verde.»
