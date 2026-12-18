import React, { useEffect, useRef } from 'react';
import Plotly, { type Config, type Data, type Layout } from 'plotly.js-dist-min';
import esLocale from 'plotly.js-locales/es';
import { Download } from 'lucide-react';
import { getThemedPlotLayout, MIRA_PLOT_CONFIG } from '../lib/plotTheme';
import { useThemeStore } from '../store/useThemeStore';

let localeLoaded = false;
if (!localeLoaded && typeof Plotly?.register === 'function') {
  Plotly.register(esLocale);
  localeLoaded = true;
}

interface ScientificPlotProps {
  title: string;
  subtitle?: string;
  data: Data[];
  layout: Partial<Layout>;
  config?: Partial<Config>;
  exportName?: string;
  height?: number;
  loading?: boolean;
  onPointClick?: (x: number) => void;
}

export const ScientificPlot: React.FC<ScientificPlotProps> = ({
  title,
  subtitle,
  data,
  layout,
  config,
  exportName = 'mira_figura',
  height = 310,
  loading = false,
  onPointClick,
}) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const clickRef = useRef(onPointClick);
  clickRef.current = onPointClick;
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const themedLayout = getThemedPlotLayout(layout, theme);
    void Plotly.react(el, data, themedLayout, { ...MIRA_PLOT_CONFIG, ...config });

    const pEl = el as unknown as {
      on?: (ev: string, cb: (e: unknown) => void) => void;
      removeAllListeners?: (ev: string) => void;
    };
    const handler = (ev: { points?: Array<{ x?: unknown }> }) => {
      if (!clickRef.current || !ev.points?.length) return;
      const xVal = Number(ev.points[0].x);
      if (Number.isFinite(xVal)) clickRef.current(xVal);
    };
    pEl.removeAllListeners?.('plotly_click');
    pEl.on?.('plotly_click', handler as (e: unknown) => void);
  }, [data, layout, config, theme]);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (el.offsetWidth > 24 && el.offsetHeight > 24) {
          Plotly.Plots.resize(el);
        }
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      Plotly.purge(el);
    };
  }, []);

  const handleDownload = (format: 'png' | 'svg') => {
    const el = elRef.current;
    if (!el) return;
    void Plotly.downloadImage(el, {
      format,
      width: 1100,
      height: 620,
      scale: format === 'png' ? 2 : 1,
      filename: exportName,
    });
  };

  return (
    <div className="mira-card">
      <div className="mira-plot-header">
        <div style={{ minWidth: 0 }}>
          <div className="mira-plot-title">{title}</div>
          {subtitle && <div className="mira-plot-sub">{subtitle}</div>}
        </div>
        <div className="mira-plot-actions">
          <button type="button" className="mira-icon-btn" onClick={() => handleDownload('png')} title="Exportar PNG">
            <Download size={12} /> PNG
          </button>
          <button type="button" className="mira-icon-btn" onClick={() => handleDownload('svg')} title="Exportar SVG vectorial">
            SVG
          </button>
        </div>
      </div>
      <div className="mira-plot-host" style={{ height, minHeight: height }}>
        {loading && (
          <div className="mira-plot-loading">
            <span className="mira-spinner" /> Calculando en motor Python…
          </div>
        )}
        <div ref={elRef} className="mira-plot-inner" />
      </div>
    </div>
  );
};
