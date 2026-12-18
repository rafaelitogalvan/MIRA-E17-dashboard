# Design System · MIRA Explorador (`v1.1.0`)

## Identidad Visual
- **Marca:** MIRA — Modelado e Ingeniería de Radioenlaces Avanzados (`MIRA Enlace v1.0.0` + `MIRA Explorador v1.1.0`).
- **Símbolo propio (`MiraLogo.tsx`):** Retícula de puntería RF sobre escudo borgoña `#5D1E35`/`#2E0C19` con borde cobre `#D98A63` y onda portadora cálida `Tx -> Rx` en terracota/cobre convergiendo al punto de mira.
- **Dirección estética:** *Burgundy Wine, Warm Parchment & Burnt Terracotta* con hojas de figuras científicas en marfil `#FFFCF8`, evitando deliberadamente azules navales, cianes y verdes genéricos.

## Paleta de Colores (Tokens CSS)
| Token | Hex | Uso |
|---|---|---|
| `--mira-deep` | `#2E0C19` | Fondo profundo de cabecera del inspector y barra inferior |
| `--mira-base` | `#421527` | Carril lateral izquierdo, panel derecho y barra de reproducción |
| `--mira-elev` | `#541D33` | Controles y superficies elevadas sobre borgoña |
| `--mira-border` | `#6D344A` | Bordes estructurales del marco |
| `--mira-canvas` | `#F3EAE1` | Lienzo principal crema pergamino |
| `--mira-surface` | `#FFFCF8` | Tarjetas operativas, tablas y hojas de gráficas científicas |
| `--mira-teal` | `#E28858` | Acento cobre luminoso sobre fondos borgoña |
| `--mira-copper` | `#C45B2C` | Acento terracota primario y elemento activo de navegación |
| `--mira-plum` | `#6D3B82` | Serie secundaria de sincronización/fase y trayectoria |
| `--mira-amber` | `#C97A16` | Estado transitorio o advertencia |
| `--mira-ok` | `#8D3D1E` | Condición calculada favorable sobre etiqueta crema `#FAF0E6` |
| `--mira-bad` | `#9F1D32` | Margen negativo, pérdida de enganche o bloqueo NLoS |

## Paleta de Trazas Científicas (`plotTheme.ts`)
- Terracota `#B84A27`, Borgoña `#7B2D43`, Ocre `#D97724`, Ciruela `#6D3B82`, Carmín `#A82436`, Expreso `#3F1425`.
- Fondo `#FFFCF8`, ejes con marcas externas y espejo (`mirror: 'ticks'`), separador decimal colombiano (`separators: ',.'`) y tipografía tabular monoespaciada.

## Escena 3D y Reglas de Composición
1. Torre reticular 3D con plato parabólico orientado en tiempo real al móvil + baliza aeronáutica + vehículo móvil **Avión 3D** o **Tren 3D** con lluvia animada proporcional a `rain_db_km` y terreno serrano visual declarado.
2. Cero dependencias de CDN: `katex`, `plotly.js-dist-min`, `three` y fuentes se empaquetan en `dashboard/dist/`.
3. Cero desbordamiento horizontal (`scrollX === 0`) probado en `800×600`, `1366×768` y `1920×1080`.
