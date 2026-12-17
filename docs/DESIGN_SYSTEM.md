# Design System · MIRA Explorador (`v1.0.0`)

## Identidad Visual
- **Marca:** MIRA — Modelado e Ingeniería de Radioenlaces Avanzados (`MIRA Enlace v1.0.0` + `MIRA Explorador v1.0.0`).
- **Símbolo propio:** Retícula de puntería RF con ejes ortogonales y dos arcos de fase convergiendo en sincronía (inspiración biomimética en la coordinación rítmica de destellos de luciérnagas).
- **Dirección estética:** Estación científica *Abyssal Cyan & Bioluminescent Teal* con hojas de figuras científicas en blanco puro estilo MATLAB/IEEE.

## Paleta de Colores (Tokens CSS)
| Token | Hex | Uso |
|---|---|---|
| `--mira-deep` | `#07131d` | Fondo profundo de cabecera del inspector y lienzo 2D/3D |
| `--mira-base` | `#0b1c2a` | Marco lateral de parámetros y barra temporal |
| `--mira-elev` | `#102638` | Superficies elevadas del chrome |
| `--mira-border` | `#24455e` | Bordes estructurales |
| `--mira-canvas` | `#dce6ef` | Lienzo principal detrás de tarjetas científicas |
| `--mira-surface` | `#ffffff` | Hojas de gráficas científicas y tablas |
| `--mira-teal` | `#2ee6d6` | Acento primario de marca y foco activo |
| `--mira-sky` | `#38bdf8` | Trayectoria móvil y lectura tabular |
| `--mira-amber` | `#f5b841` | Umbral estático / estado transitorio / pendiente |
| `--mira-ok` | `#22d39a` | Condición calculada favorable (siempre acompañada de texto) |
| `--mira-bad` | `#ff5e6c` | Condición calculada desfavorable o bloqueo LoS |

## Paleta de Trazas Científicas (`plotTheme.ts`)
- Azul cobalto `#0b5ed7`, Teal `#00897b`, Naranja `#d95319`, Ámbar `#b45309`, Púrpura `#7e2f8e`, Carmesí `#c0264b`.
- Fondo blanco `#ffffff`, ejes con marcas externas y espejo (`mirror: 'ticks'`), separador decimal colombiano (`separators: ',.'`) y tipografía tabular monoespaciada.

## Reglas de Composición y Accesibilidad
1. Todo color operativo se acompaña de texto explícito (`Enganchado`, `Fuera umbral`, `M >= 0 dB`, `Pendiente`).
2. Cero dependencias de CDN: `katex`, `plotly.js-dist-min`, `three` y fuentes se empaquetan en `dashboard/dist/`.
3. Cero desbordamiento horizontal (`scrollX === 0`) probado en `800×600`, `1366×768` y `1920×1080`.
4. En pantallas menores a `1280 px`, el inspector derecho pasa a cajón superpuesto para no aplastar las gráficas.
