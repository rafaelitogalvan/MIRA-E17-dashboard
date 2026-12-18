import type { Config, Layout } from 'plotly.js-dist-min';

/** Paleta científica cálida Borgoña · Terracota · Ciruela · Ámbar sobre lienzo marfil. */
export const MIRA_PLOT_COLORS = {
  cobalt: '#B84A27',   // Terracota quemado principal (trayectoria / Doppler / primario)
  teal: '#7B2D43',     // Borgoña vino intenso (margen / potencia / secundario)
  orange: '#D97724',   // Ocre cobre cálido (distancia / envolvente)
  amber: '#9A6312',    // Bronce dorado (umbral / advertencia)
  purple: '#6D3B82',   // Ciruela imperial (fase / sincronizador)
  crimson: '#A82436',  // Carmín vino (falla / pérdida / umbral crítico)
  navy: '#3F1425',     // Expreso borgoña (ejes / referencia analítica)
  slate: '#78626A',    // Topo cálido (grilla / auxiliares)
};

export function miraPlotLayout(
  xTitle: string,
  yTitle: string,
  extra?: Partial<Layout>,
): Partial<Layout> {
  const baseX = {
    title: { text: xTitle, standoff: 7, font: { size: 11.5, color: '#2E1A22' } },
    automargin: true,
    showgrid: true,
    gridcolor: '#E9DDD1',
    gridwidth: 1,
    zeroline: true,
    zerolinecolor: '#B59E94',
    zerolinewidth: 1,
    showline: true,
    linecolor: '#4F353F',
    linewidth: 1.2,
    mirror: 'ticks' as const,
    ticks: 'outside' as const,
    ticklen: 5,
    tickcolor: '#4F353F',
    tickfont: { size: 10.5, color: '#3B252E' },
    minor: {
      ticks: 'outside' as const,
      ticklen: 2.5,
      showgrid: true,
      gridcolor: '#F6EFE8',
    },
    showspikes: true,
    spikemode: 'across',
    spikecolor: '#B84A27',
    spikethickness: 1,
    spikedash: 'dot',
  };

  const baseY = {
    title: { text: yTitle, standoff: 7, font: { size: 11.5, color: '#2E1A22' } },
    automargin: true,
    showgrid: true,
    gridcolor: '#E9DDD1',
    gridwidth: 1,
    zeroline: true,
    zerolinecolor: '#B59E94',
    zerolinewidth: 1,
    showline: true,
    linecolor: '#4F353F',
    linewidth: 1.2,
    mirror: 'ticks' as const,
    ticks: 'outside' as const,
    ticklen: 5,
    tickcolor: '#4F353F',
    tickfont: { size: 10.5, color: '#3B252E' },
    minor: {
      ticks: 'outside' as const,
      ticklen: 2.5,
      showgrid: true,
      gridcolor: '#F6EFE8',
    },
  };

  const ex = (extra ?? {}) as Record<string, unknown>;
  return {
    autosize: true,
    paper_bgcolor: '#FFFCF8',
    plot_bgcolor: '#FFFCF8',
    margin: { l: 58, r: 22, t: 52, b: 46 },
    separators: ',.',
    font: {
      family: 'Inter, "Segoe UI", system-ui, sans-serif',
      size: 11,
      color: '#23151B',
    },
    legend: {
      orientation: 'h',
      x: 0,
      xanchor: 'left',
      y: 1.02,
      yanchor: 'bottom',
      bgcolor: 'rgba(255,252,248,0.95)',
      bordercolor: '#D8C7B8',
      borderwidth: 1,
      font: { size: 10, color: '#2E1A22' },
    },
    hovermode: 'x unified',
    ...extra,
    xaxis: ex.xaxis ? { ...baseX, ...(ex.xaxis as Record<string, unknown>) } : baseX,
    yaxis: ex.yaxis ? { ...baseY, ...(ex.yaxis as Record<string, unknown>) } : baseY,
  };
}

export const MIRA_PLOT_CONFIG: Partial<Config> = {
  responsive: true,
  displaylogo: false,
  displayModeBar: 'hover',
  modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
  locale: 'es',
};
