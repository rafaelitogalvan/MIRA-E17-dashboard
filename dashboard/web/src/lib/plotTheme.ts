import type { Config, Layout } from 'plotly.js-dist-min';

export const MIRA_PLOT_COLORS = {
  cobalt: '#0b5ed7',
  teal: '#00897b',
  orange: '#d95319',
  amber: '#b45309',
  purple: '#7e2f8e',
  crimson: '#c0264b',
  navy: '#0b1c2a',
  slate: '#64748b',
};

export function miraPlotLayout(
  xTitle: string,
  yTitle: string,
  extra?: Partial<Layout>,
): Partial<Layout> {
  const baseX = {
    title: { text: xTitle, standoff: 7, font: { size: 12, color: '#0f172a' } },
    automargin: true,
    showgrid: true,
    gridcolor: '#dfe7ef',
    gridwidth: 1,
    zeroline: true,
    zerolinecolor: '#94a3b8',
    zerolinewidth: 1,
    showline: true,
    linecolor: '#334155',
    linewidth: 1.2,
    mirror: 'ticks' as const,
    ticks: 'outside' as const,
    ticklen: 5,
    tickcolor: '#334155',
    tickfont: { size: 11, color: '#1e293b' },
    minor: {
      ticks: 'outside' as const,
      ticklen: 2.5,
      showgrid: true,
      gridcolor: '#f1f5f9',
    },
    showspikes: true,
    spikemode: 'across',
    spikecolor: '#00897b',
    spikethickness: 1,
    spikedash: 'dot',
  };

  const baseY = {
    title: { text: yTitle, standoff: 7, font: { size: 12, color: '#0f172a' } },
    automargin: true,
    showgrid: true,
    gridcolor: '#dfe7ef',
    gridwidth: 1,
    zeroline: true,
    zerolinecolor: '#94a3b8',
    zerolinewidth: 1,
    showline: true,
    linecolor: '#334155',
    linewidth: 1.2,
    mirror: 'ticks' as const,
    ticks: 'outside' as const,
    ticklen: 5,
    tickcolor: '#334155',
    tickfont: { size: 11, color: '#1e293b' },
    minor: {
      ticks: 'outside' as const,
      ticklen: 2.5,
      showgrid: true,
      gridcolor: '#f1f5f9',
    },
  };

  const ex = (extra ?? {}) as Record<string, unknown>;
  return {
    autosize: true,
    paper_bgcolor: '#ffffff',
    plot_bgcolor: '#ffffff',
    margin: { l: 58, r: 18, t: 52, b: 46 },
    separators: ',.',
    font: {
      family: 'Inter, "Segoe UI", system-ui, sans-serif',
      size: 11,
      color: '#0f172a',
    },
    legend: {
      orientation: 'h',
      x: 0,
      xanchor: 'left',
      y: 1.02,
      yanchor: 'bottom',
      bgcolor: 'rgba(255,255,255,0.95)',
      bordercolor: '#cbd5e1',
      borderwidth: 1,
      font: { size: 10, color: '#0f172a' },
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
