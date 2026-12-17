# Auditoría inicial · 17 dic. 2026

| Hallazgo | Impacto | Corrección | Verificación |
|---|---|---|---|
| `mediciones.xlsx` no está en el ZIP; el script genera 23 puntos como FSPL − 3.02 dB | Invalida la afirmación de validación experimental independiente | Etiquetar CSV como sintético hasta recuperar originales | Revisado en `E17_maestro_300GHz.m`, líneas 33–63 |
| R²=1 sobre puntos usados para ajustar | No mide generalización | Exigir datos separados y procedencia | Pendiente de datos originales |
| Coeficientes atmosféricos fijos en legado | No equivalen a ITU-R P.676/P.838 completos | Mostrar como supuestos; implementar recomendaciones con tablas oficiales | Pendiente |
| Criterio Adler instantáneo con Doppler variable | No demuestra enganche dinámico | Integrar fase continua y examinar deslizamientos | Motor RK4 agregado; prueba dinámica ampliada pendiente |
| MATLAB y Simulink no encontrados en PATH | No se puede afirmar ejecución local | Conservar scripts y verificar instalación manualmente | `Get-Command matlab` sin resultado |
| Bitácora S1 es imagen escaneada | Texto no extraíble directamente | Inspección visual/OCR | Pendiente |

Se localizó una [página de conjuntos de datos del laboratorio de Niigata](https://radio.eng.niigata-u.ac.jp/datasets/sub-thz/) con un archivo anunciado para el escenario de calle urbana a 154/300 GHz. No se pudo descargar el XLSX: la consulta web no abrió el archivo y Python rechazó su certificado TLS. No se desactivó la verificación del certificado. Aún no se ha demostrado que ese XLSX corresponda a los 23 puntos del legado. Además, la página combina una mención a CC BY 4.0 con una restricción escrita para uso comercial; revisar licencia antes de redistribuir datos.

HORIZON se revisó como referencia de organización e interfaz, no como fuente del modelo E17. [Repositorio](https://github.com/rafaelitogalvan/HORIZON-paquete).

