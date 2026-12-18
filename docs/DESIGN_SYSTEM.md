# Design System · MIRA Explorador (`v1.2.0`)

## Identidad Visual
- **Marca:** MIRA — Modelado e Ingeniería de Radioenlaces Avanzados (`MIRA Enlace v1.0.0` + `MIRA Explorador v1.2.0`).
- **Símbolo propio (`MiraLogo.tsx`):** Retícula de puntería RF sobre escudo berenjena `#491E34` con borde terracota y onda portadora cálida `Tx -> Rx` convergiendo al punto de mira.
- **Paleta oficial obligatoria (cero azul marino, cian ni verde dominantes):**

| Token | Hex | Uso |
|---|---|---|
| `--mira-base` | `#491E34` | Berenjena profundo · Carril lateral, panel derecho y cabeceras |
| `--mira-copper` | `#BF4C24` | Terracota · Acento primario, elemento activo y traza principal |
| `--mira-canvas` | `#F8F1E7` | Marfil · Lienzo cálido de trabajo y soporte de figuras |
| `--mira-plum` | `#A66B83` | Malva · Bordes elevados, envolventes y serie secundaria |
| `--mira-text` | `#292229` | Carbón · Tipografía principal y ejes de gráficas |

## Paleta de Trazas Científicas (`plotTheme.ts`)
- Terracota `#BF4C24`, Berenjena `#491E34`, Ocre `#D97724`, Malva `#A66B83`, Carmín `#A82436`, Carbón `#292229`.
- Fondo marfil `#FFFCF8`, ejes con marcas externas y espejo (`mirror: 'ticks'`), separador decimal colombiano (`separators: ',.'`) y tipografía tabular monoespaciada.

## Escena 3D, Respaldo 2D y Reglas de Composición
1. Escena 3D con torre reticular + reflector parabólico articulado, **Avión 3D** o **Tren 3D**, lluvia animada proporcional a `rain_db_km`, controles de cámara (**Perspectiva**, **Superior**, **Lateral**) y respaldo automático a **Vista 2D** si WebGL no está disponible.
2. Cero dependencias de CDN: `katex`, `plotly.js-dist-min`, `three` y fuentes empacados en `dashboard/dist/`.
3. Cero desbordamiento horizontal (`scrollX === 0`) verificado en `800×600`, `1366×768` y `1920×1080`.
