import type { Config, Layout } from 'plotly.js-dist-min';
import type { MiraTheme } from '../store/useThemeStore';

/** Paleta científica MIRA: Berenjena (#491E34), Terracota (#BF4C24), Malva (#A66B83), Carbón (#292229). */
export const MIRA_PLOT_COLORS = {
  cobalt: '#BF4C24',   // Terracota primario
  teal: '#38BDF8',     // Cian técnico (legible en oscuro y claro)
  orange: '#E87448',   // Cobre cálido
  amber: '#D97706',    // Ámbar dorado
  purple: '#A66B83',   // Malva
  crimson: '#E11D48',  // Carmín falla/umbral
  navy: '#491E34',     // Berenjena profundo
  slate: '#94828E',    // Topo neutro
  emerald: '#10B981',  // Verde enganche
};

export function getThemedPlotLayout(
  baseLayout: Partial<Layout>,
  _theme?: MiraTheme,
): Partial<Layout> {
  const bg = '#FFFFFF';
  const text = '#2D242B';
  const grid = '#ECE4DF';
  const minorGrid = '#F7F3F0';
  const axisLine = '#6E5A65';
  const zeroLine = '#B9A7B0';
  const legendBg = 'rgba(255,255,255,0.95)';
  const legendBorder = '#E2D7D2';

  const patchAxis = (ax: Record<string, unknown> | undefined) => {
    if (!ax) return undefined;
    return {
      ...ax,
      title:
        typeof ax.title === 'object' && ax.title
          ? { ...(ax.title as Record<string, unknown>), font: { size: 11.5, color: text } }
          : ax.title,
      gridcolor: grid,
      zerolinecolor: zeroLine,
      linecolor: axisLine,
      tickcolor: axisLine,
      tickfont: { size: 10.5, color: text },
      minor:
        typeof ax.minor === 'object' && ax.minor
          ? { ...(ax.minor as Record<string, unknown>), gridcolor: minorGrid }
          : ax.minor,
    };
  };

  const bl = baseLayout as Record<string, unknown>;
  return {
    ...baseLayout,
    paper_bgcolor: bg,
    plot_bgcolor: bg,
    font: {
      family: 'Inter, "Segoe UI", system-ui, sans-serif',
      size: 11,
      color: text,
    },
    legend: {
      ...(typeof bl.legend === 'object' && bl.legend ? (bl.legend as Record<string, unknown>) : {}),
      bgcolor: legendBg,
      bordercolor: legendBorder,
      font: { size: 10, color: text },
    },
    xaxis: patchAxis(bl.xaxis as Record<string, unknown> | undefined),
    yaxis: patchAxis(bl.yaxis as Record<string, unknown> | undefined),
    ...(bl.yaxis2 ? { yaxis2: patchAxis(bl.yaxis2 as Record<string, unknown>) } : {}),
  } as Partial<Layout>;
}

export function miraPlotLayout(
  xTitle: string,
  yTitle: string,
  extra?: Partial<Layout>,
): Partial<Layout> {
  const baseX = {
    title: { text: xTitle, standoff: 7, font: { size: 11.5, color: '#292229' } },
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
    spikecolor: '#E87448',
    spikethickness: 1,
    spikedash: 'dot',
  };

  const baseY = {
    title: { text: yTitle, standoff: 7, font: { size: 11.5, color: '#292229' } },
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
    paper_bgcolor: '#FFFFFF',
    plot_bgcolor: '#FFFFFF',
    margin: { l: 58, r: 22, t: 52, b: 46 },
    separators: ',.',
    font: {
      family: 'Inter, "Segoe UI", system-ui, sans-serif',
      size: 11,
      color: '#292229',
    },
    legend: {
      orientation: 'h',
      x: 0,
      xanchor: 'left',
      y: 1.02,
      yanchor: 'bottom',
      bgcolor: 'rgba(255,253,249,0.95)',
      bordercolor: '#D8C7B8',
      borderwidth: 1,
      font: { size: 10, color: '#292229' },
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
